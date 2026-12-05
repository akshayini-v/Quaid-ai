import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, Copy, MessageCircle, Phone, RotateCcw, ShieldCheck, Share2 } from 'lucide-react';
import VerdictBadge from '../components/VerdictBadge';
import type { AnalysisResult, RedFlag, Verdict } from '../services/api';

const BORDER: Record<Verdict, string> = {
  SCAM: 'border-scam/60',
  RISKY: 'border-risky/60',
  'SAFE-LOOKING': 'border-safe/60',
};

const SEVERITY_LABEL: Record<RedFlag['severity'], string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Minor',
};

const SEVERITY_CLASS: Record<RedFlag['severity'], string> = {
  critical: 'text-scam border-scam/40 bg-scam/10',
  high: 'text-scam border-scam/30 bg-scam/5',
  medium: 'text-risky border-risky/40 bg-risky/10',
  low: 'text-muted border-line bg-ink',
};

const SOURCE_LABEL: Record<RedFlag['source'], string> = {
  rule: 'Rule engine',
  domain: 'Domain check',
  ai: 'AI review',
  ml: 'ML text model (prediction only)',
};

const METHOD_LABEL: Record<string, string> = {
  used: 'Used',
  unavailable: 'Unavailable',
  skipped: 'Not run',
  not_applicable: 'Not applicable',
  not_verified: 'Not verified',
};

/** Plain-text summary for copy and sharing. Built only from what the server returned. */
export function buildResultText(result: AnalysisResult): string {
  const lines = [
    'YOUTH FRAUD SHIELD',
    `Verdict: ${result.verdict}`,
    result.headline ? result.headline : '',
    result.explanation,
    '',
    'Red flags:',
    ...(result.redFlags.length ? result.redFlags.map((f, i) => `${i + 1}. ${f.title}`) : ['None detected by the checks that ran.']),
    '',
    `Recommended action: ${result.recommendedAction}`,
    result.emergencyNote ? `\n${result.emergencyNote}` : '',
    '',
    result.disclaimer,
  ];
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildShareMessage(result: AnalysisResult): string {
  const verdictText =
    result.verdict === 'SAFE-LOOKING'
      ? 'had no known red flags, but still verify it'
      : `was marked ${result.verdict}`;
  return `A job or internship offer I received ${verdictText} by Youth Fraud Shield. Do not pay any fee or share OTP, bank or Aadhaar details to a recruiter. Verify on the company's official website first.`;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const result = (location.state as { result?: AnalysisResult } | null)?.result;
  const [notice, setNotice] = useState<string | null>(null);

  if (!result) return <Navigate to="/check" replace />;

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const onCopy = async () => {
    flash((await copyToClipboard(buildResultText(result))) ? 'Result copied.' : 'Copy is not available here. Select the text and copy it instead.');
  };

  const onWarnFriends = async () => {
    const message = buildShareMessage(result);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Youth Fraud Shield warning', text: message });
        return;
      } catch {
        // The user cancelled or sharing failed: fall back to copying.
      }
    }
    flash((await copyToClipboard(message)) ? 'Warning message copied. Forward it to your friends.' : 'Copy is not available here. Select the message and share it manually.');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">Results</p>

      {/* Verdict first and most visible */}
      <section aria-labelledby="verdict-heading" className={`surface mt-3 border-2 p-6 sm:p-8 ${BORDER[result.verdict]}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="verdict-heading" className="sr-only">Verdict</h1>
          <VerdictBadge verdict={result.verdict} />
          <span className="text-sm text-muted">Risk level: <span className="font-semibold text-white">{result.riskLevel}</span></span>
        </div>
        {result.headline && <p className="mt-4 text-2xl font-bold text-white sm:text-3xl">{result.headline}</p>}
        <p className="mt-3 text-base leading-relaxed text-text">{result.explanation}</p>
        {result.aiSummary && (
          <p className="mt-4 rounded-xl border border-line bg-ink p-4 text-sm text-muted">
            <span className="font-semibold text-white">AI review: </span>
            {result.aiSummary}
          </p>
        )}
      </section>

      {/* Red flags */}
      <section className="surface mt-6 p-6" aria-labelledby="flags-heading">
        <h2 id="flags-heading" className="text-lg font-semibold text-white">
          Red flags
        </h2>
        {result.redFlags.length ? (
          <ol className="mt-4 space-y-3">
            {result.redFlags.map((flag, index) => (
              <li key={`${flag.ruleId}-${index}`} className="flex gap-3 rounded-xl border border-line bg-ink p-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-panel-2 text-sm font-bold text-white">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-base text-text">{flag.title}</p>
                  {flag.evidence && <p className="mt-1 text-sm text-muted">Quote: “{flag.evidence}”</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full border px-2 py-0.5 font-semibold ${SEVERITY_CLASS[flag.severity]}`}>{SEVERITY_LABEL[flag.severity]}</span>
                    <span className="text-muted">Source: {SOURCE_LABEL[flag.source]}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-text">
            <ShieldCheck size={18} className="text-safe" aria-hidden="true" /> No known red flags were detected by the checks that ran.
          </p>
        )}
      </section>

      {/* Action */}
      <section className="surface mt-6 p-6" aria-labelledby="action-heading">
        <h2 id="action-heading" className="text-lg font-semibold text-white">Recommended next action</h2>
        <p className="mt-3 text-base text-text">{result.recommendedAction}</p>
        {result.emergencyNote && (
          <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-scam/40 bg-scam/10 p-4 text-sm text-text">
            <Phone size={18} className="mt-0.5 shrink-0 text-scam" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Already paid or shared details?</p>
              <p className="mt-1">{result.emergencyNote}</p>
            </div>
          </div>
        )}
      </section>

      {/* Detection methods and company info */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="surface p-6" aria-labelledby="methods-heading">
          <h2 id="methods-heading" className="text-lg font-semibold text-white">Detection methods</h2>
          <ul className="mt-4 divide-y divide-line">
            {result.detectionMethods.map((m) => (
              <li key={m.name} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-white">{m.name}</span>
                  <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-muted">{METHOD_LABEL[m.status] ?? m.status}</span>
                </div>
                <p className="mt-1 text-sm text-muted">{m.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface p-6" aria-labelledby="company-heading">
          <h2 id="company-heading" className="text-lg font-semibold text-white">Company and domain</h2>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-muted">Verification status</p>
          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-risky">
            <AlertTriangle size={16} aria-hidden="true" /> {result.companyInfo.status}
          </p>
          <p className="mt-2 text-sm text-muted">{result.companyInfo.detail}</p>
          {result.companyInfo.domains.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {result.companyInfo.domains.map((d) => (
                <li key={`${d.source}-${d.host}`} className="rounded-lg border border-line bg-ink px-3 py-2 text-sm">
                  <span className="font-mono text-text">{d.host}</span>
                  <span className="ml-2 text-muted">
                    {d.freeEmail ? '· free email provider' : d.classification === 'lookalike' ? '· possible look-alike of ' + d.brand : d.classification === 'brand_unlisted' ? '· uses the name ' + d.brand : d.classification === 'official' ? '· matches a reference official domain' : ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">No email address or link was found in this offer.</p>
          )}
        </section>
      </div>

      {result.extractedText && (
        <section className="surface mt-6 p-6" aria-labelledby="extracted-heading">
          <h2 id="extracted-heading" className="text-lg font-semibold text-white">Text we read from your upload</h2>
          <p className="mt-1 text-sm text-muted">Check this is correct. OCR can make mistakes.</p>
          <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-ink p-4 text-sm text-text">{result.extractedText}</pre>
        </section>
      )}

      {result.note && <p className="mt-6 text-sm text-muted">{result.note}</p>}

      {/* Actions */}
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <button type="button" className="btn-secondary" onClick={() => navigate('/check')}>
          <RotateCcw size={16} aria-hidden="true" /> Check another offer
        </button>
        <button type="button" className="btn-secondary" onClick={onCopy}>
          <Copy size={16} aria-hidden="true" /> Copy result
        </button>
        <button type="button" className="btn-primary" onClick={onWarnFriends}>
          <Share2 size={16} aria-hidden="true" /> Warn my friends
        </button>
      </div>
      <div role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-safe">
        {notice && (
          <span className="inline-flex items-center gap-2">
            <Check size={14} aria-hidden="true" /> {notice}
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link to="/learn" className="inline-flex items-center gap-2 text-brand hover:underline">
          <MessageCircle size={14} aria-hidden="true" /> Learn the warning signs
        </Link>
        <Link to="/company" className="text-brand hover:underline">Check a company and domain</Link>
      </div>

      <p className="mt-8 rounded-xl border border-line bg-panel/60 p-4 text-sm text-muted">{result.disclaimer}</p>
    </div>
  );
}
