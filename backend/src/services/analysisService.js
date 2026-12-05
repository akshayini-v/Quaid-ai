import { runRuleEngine, DEFAULT_RULES } from './ruleEngine.js';
import { analyzeDomains } from './domainService.js';
import { analyzeOfferWithGemini } from './geminiService.js';
import { predictWithMl } from './mlService.js';
import { collapseWhitespace } from '../utils/extractors.js';

/**
 * Combines the stages into one explainable verdict.
 *  Stage 1: rule engine (known red flags, payment requests, pressure, sensitive data).
 *  Stage 2: domain and email checks (look-alike and brand comparisons, free email use).
 *  Stage 3: Gemini contextual analysis (optional; can only escalate SAFE-LOOKING to RISKY,
 *           and only with a quote that really appears in the offer).
 *  Stage 4: verdict.
 *
 *  SCAM:         at least one critical rule (for example a registration or laptop deposit, or a request for an OTP).
 *  RISKY:        combined warning score of 2 or more, but no critical rule.
 *  SAFE-LOOKING: no significant red flags were found by the checks that ran. It is never a guarantee.
 */

export const VERDICTS = Object.freeze({
  SCAM: 'SCAM',
  RISKY: 'RISKY',
  SAFE: 'SAFE-LOOKING',
});

export const RISKY_THRESHOLD = 2;

const RISK_LEVEL = { SCAM: 'High', RISKY: 'Medium', 'SAFE-LOOKING': 'Low' };

const HEADLINES = {
  payment_request: 'Payment requested before recruitment.',
  sensitive_information: 'Asks for private identity or bank details.',
  task_scam: 'A paid task job that asks for money.',
  unrealistic_salary: 'Promises unrealistic pay.',
  recruitment_irregularity: 'The hiring process looks irregular.',
  suspicious_communication: 'Suspicious recruiter communication.',
  pressure_tactic: 'Uses pressure to rush you.',
  fake_offer_document: 'The offer lacks verifiable details.',
  domain: 'The sender or website needs checking.',
  ai: 'Concerns found in the wording of the offer.',
};

const DISCLAIMER =
  'Safe-looking means no known red flags were detected. It does not guarantee that the offer is genuine.';
const EMERGENCY_NOTE =
  'If you have already paid money or shared an OTP, bank details or card details, call the cybercrime helpline 1930 or report at https://cybercrime.gov.in/ immediately.';

const DEFAULT_ACTION = {
  [VERDICTS.SCAM]: "Do not pay. Visit the company's official careers website independently.",
  [VERDICTS.RISKY]: 'Verify the company through its official website before you share any details or money.',
  [VERDICTS.SAFE]: 'Still verify the company through its official website before you share personal details.',
};

function normaliseForQuote(value) {
  return collapseWhitespace(value).toLowerCase().replace(/[“”"']/g, '');
}

/** Keeps only AI flags whose quote really appears in the offer. Other AI claims are dropped. */
export function validateAiFlags(flags, offerText) {
  const haystack = normaliseForQuote(offerText);
  return (flags ?? []).filter((flag) => {
    if (!flag?.quote) return false;
    return haystack.includes(normaliseForQuote(flag.quote));
  });
}

function headlineFor(topFlag) {
  if (!topFlag) return null;
  if (topFlag.source === 'rule') return HEADLINES[topFlag.category] ?? HEADLINES.payment_request;
  if (topFlag.source === 'domain') return HEADLINES.domain;
  return HEADLINES.ai;
}

/**
 * Builds the full analysis response.
 * @param {{ text: string, inputType: 'text'|'image'|'url'|'voice', extractedText?: string,
 *           companyName?: string, websiteUrl?: string, email?: string, useAi?: boolean,
 *           aiResult?: object, aiStatus?: object }} input
 */
export async function analyzeOffer(input) {
  const text = collapseWhitespace(input.text);
  const ruleResult = runRuleEngine(text, DEFAULT_RULES);
  const domainResult = analyzeDomains({
    text,
    emails: ruleResult.entities.emails,
    urls: ruleResult.entities.urls,
    companyName: input.companyName,
    websiteUrl: input.websiteUrl,
    email: input.email,
  });

  let aiOutcome = input.aiOutcome ?? null;
  if (!aiOutcome) {
    if (input.useAi === false) {
      aiOutcome = { status: 'skipped', reason: 'AI analysis was not requested for this check.' };
    } else {
      const summary = ruleResult.matches.map((m) => m.id).join(', ');
      aiOutcome = await analyzeOfferWithGemini(text, summary);
    }
  }

  const verifiedAiFlags =
    aiOutcome.status === 'used' ? validateAiFlags(aiOutcome.result.redFlags, text) : [];

  // Stage 2b: ML text model (optional). Its output is a signal, never a decision on its own.
  const mlOutcome = input.useMl === false
    ? { status: 'skipped', reason: 'The ML model check was not requested.' }
    : await predictWithMl(text);

  // Stage 4: verdict
  const score = ruleResult.score + domainResult.score;
  let verdict;
  if (ruleResult.hasCritical) verdict = VERDICTS.SCAM;
  else if (score >= RISKY_THRESHOLD) verdict = VERDICTS.RISKY;
  else verdict = VERDICTS.SAFE;

  const aiEscalated =
    verdict === VERDICTS.SAFE &&
    aiOutcome.status === 'used' &&
    aiOutcome.result.verdictSuggestion !== VERDICTS.SAFE &&
    verifiedAiFlags.length > 0;
  if (aiEscalated) verdict = VERDICTS.RISKY;

  // The ML model can raise SAFE-LOOKING to RISKY only when a rule or domain check already found something.
  // It never produces SCAM, and it never decides alone.
  const mlSaysFraud = mlOutcome.status === 'used' && mlOutcome.prediction === 'FRAUDULENT';
  const mlEscalated =
    verdict === VERDICTS.SAFE && mlSaysFraud && ruleResult.matches.length + domainResult.indicators.length > 0;
  if (mlEscalated) verdict = VERDICTS.RISKY;

  // A SAFE-LOOKING result shows no red flags, so the ML note appears only when the verdict is already a warning.
  const mlFlagList = mlSaysFraud && verdict !== VERDICTS.SAFE
    ? [{
        title: 'The wording resembles fake offers in our ML model. This is a model prediction, not confirmed evidence.',
        weight: 1,
        severity: 'low',
        source: 'ml',
        category: 'ml',
        ruleId: 'ML-FRAUD',
      }]
    : [];

  // Red flags, strongest first, at most three.
  const flagCandidates = [
    ...ruleResult.matches.map((m) => ({
      title: m.redFlag,
      weight: m.weight,
      severity: m.severity,
      source: 'rule',
      category: m.category,
      ruleId: m.id,
    })),
    ...domainResult.indicators.map((d) => ({
      title: d.title,
      weight: d.weight,
      severity: d.severity,
      source: 'domain',
      category: 'domain',
      ruleId: d.id,
    })),
    ...verifiedAiFlags.map((f) => ({
      title: f.title,
      weight: 1,
      severity: 'low',
      source: 'ai',
      category: 'ai',
      ruleId: 'AI',
      evidence: f.quote,
    })),
  ].concat(mlFlagList).sort((a, b) => b.weight - a.weight);

  const topFlags = flagCandidates.slice(0, 3).map((f) => ({
    title: f.title,
    severity: f.severity,
    source: f.source,
    ruleId: f.ruleId,
    evidence: f.evidence ?? undefined,
  }));

  const topRule = ruleResult.matches[0];
  const topFlag = flagCandidates[0];
  const headline = headlineFor(topFlag) ?? null;

  const explanation = buildExplanation(verdict, headline, aiEscalated);
  const recommendedAction = buildAction(verdict, topRule, domainResult.indicators[0]);

  return {
    verdict,
    riskLevel: RISK_LEVEL[verdict],
    headline: verdict === VERDICTS.SAFE ? null : headline,
    explanation,
    redFlags: topFlags,
    recommendedAction,
    emergencyNote: verdict === VERDICTS.SCAM ? EMERGENCY_NOTE : null,
    disclaimer: DISCLAIMER,
    detectionMethods: buildDetectionMethods({ ruleResult, domainResult, aiOutcome, verifiedAiFlags, aiEscalated, mlOutcome, mlEscalated }),
    // No registry or live company source is connected, so company identity is never confirmed here.
    verificationStatus: 'NOT_VERIFIED',
    companyInfo: buildCompanyInfo(domainResult),
    entities: ruleResult.entities,
    score,
    aiSummary: aiOutcome.status === 'used' ? aiOutcome.result.summary : null,
    inputType: input.inputType,
    extractedText: input.extractedText ?? undefined,
    analysedAt: new Date().toISOString(),
  };
}

function buildExplanation(verdict, headline, aiEscalated) {
  if (verdict === VERDICTS.SCAM) {
    return `${headline ?? 'Strong scam signals were found.'} Do not pay or share personal details.`;
  }
  if (verdict === VERDICTS.RISKY) {
    const extra = aiEscalated ? ' The AI review also found concerns in the wording.' : '';
    return `Several warning signs were found. The offer cannot be confirmed as genuine from these checks.${extra}`;
  }
  return 'No known red flags were detected by the checks that ran. This does not guarantee that the offer is genuine.';
}

function buildAction(verdict, topRule, topDomain) {
  if (topRule && (verdict === VERDICTS.SCAM || verdict === VERDICTS.RISKY)) {
    return topRule.recommendedAction;
  }
  if (topDomain && verdict === VERDICTS.RISKY) {
    return 'Check the domain or sender through the company\'s official website before you reply.';
  }
  return DEFAULT_ACTION[verdict];
}

function buildDetectionMethods({ ruleResult, domainResult, aiOutcome, verifiedAiFlags, aiEscalated, mlOutcome, mlEscalated }) {
  const mlDetail = {
    used: `Predicted ${mlOutcome.prediction} from the wording. ${mlEscalated ? 'Raised the verdict to RISKY because rules or domain checks also found something.' : 'It does not change the verdict on its own.'}`,
    failed: mlOutcome.reason,
    unavailable: mlOutcome.reason,
    skipped: mlOutcome.reason,
  };
  const aiDetail = {
    used: aiEscalated
      ? `Reviewed the wording. Found ${verifiedAiFlags.length} concern(s) with quotes from the offer.`
      : `Reviewed the wording. ${verifiedAiFlags.length ? `${verifiedAiFlags.length} concern(s) with quotes found.` : 'No additional concerns with quotes from the offer.'}`,
    failed: aiOutcome.reason ?? 'AI analysis did not complete. The rule engine result is shown.',
    unavailable: aiOutcome.reason ?? 'AI analysis is not configured. The rule engine result is shown.',
    skipped: 'AI analysis was not requested for this check.',
  };

  return [
    {
      name: 'Rule engine',
      status: 'used',
      detail: `${ruleResult.rulesChecked} rules checked, ${ruleResult.matches.length} matched.`,
    },
    {
      name: 'Domain and sender checks',
      status: domainResult.domains.length ? 'used' : 'not_applicable',
      detail: domainResult.domains.length
        ? `${domainResult.domains.length} domain(s) compared with the reference list. This is not a live verification.`
        : 'No email address or link was found in the offer.',
    },
    {
      name: 'AI contextual analysis',
      status: aiOutcome.status === 'used' ? 'used' : aiOutcome.status === 'skipped' ? 'skipped' : 'unavailable',
      detail: aiDetail[aiOutcome.status] ?? aiDetail.unavailable,
    },
    {
      name: 'ML text model',
      status: mlOutcome.status === 'used' ? 'used' : mlOutcome.status === 'skipped' ? 'skipped' : 'unavailable',
      detail: mlDetail[mlOutcome.status],
    },
    {
      name: 'Company registration check',
      status: 'not_verified',
      detail: 'No reliable company registry source is connected. Not verified.',
    },
  ];
}

function buildCompanyInfo(domainResult) {
  const domains = domainResult.domains.map((d) => ({
    host: d.host,
    source: d.source,
    freeEmail: d.freeEmail,
    classification: d.classification,
    brand: d.brand,
  }));
  return {
    status: 'Not verified',
    detail: 'Company identity and domain registration were not verified. A domain match or a professional-looking site does not prove that a company is genuine.',
    domains,
  };
}
