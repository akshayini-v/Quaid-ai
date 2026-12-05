/**
 * Formats verdicts as WhatsApp messages. Shared by the Twilio webhook and the local demo simulator.
 * Plain text only, with short lines and simple English.
 */

const MAX_MESSAGE_CHARS = 1500;
const SITE_LINE = process.env.PUBLIC_WEB_URL ? `\nCheck any offer at ${process.env.PUBLIC_WEB_URL}` : '';

export const HELP_TEXT = [
  '🛡️ YOUTH FRAUD SHIELD',
  '',
  'Forward or paste a job or internship offer here and I will check it.',
  'You can also send a screenshot of the offer.',
  '',
  'Remember: no genuine employer asks you to pay a registration, training or laptop deposit.',
  '',
  'Cybercrime helpline: 1930',
].join('\n');

/** Keeps the message WhatsApp-sized and drops forwarding markers such as "Forwarded many times". */
export function cleanIncomingText(body) {
  return String(body ?? '')
    .replace(/^\s*(forwarded( many times)?|fwd:)\s*$/gim, '')
    .replace(/\*+forwarded[^\n]*\*+/gi, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Reply format agreed for the bot. Every value comes from the shared analysis result. */
export function formatVerdictReply(result) {
  const reasons = (result.redFlags ?? []).slice(0, 3).map((f, i) => `${i + 1}. ${f.title}`);
  const verification = (result.verificationStatus ?? 'NOT_VERIFIED').replace(/_/g, ' ');

  const lines = [
    '🛡️ YOUTH FRAUD SHIELD',
    '',
    `Verdict: ${result.verdict}`,
    `Risk: ${String(result.riskLevel ?? 'Low').toUpperCase()}`,
    '',
    'Why we flagged it:',
    ...(reasons.length ? reasons : ['No known red flags were detected by the checks that ran.']),
    '',
    'Recommended action:',
    result.recommendedAction,
  ];

  if (result.verdict === 'SCAM') {
    lines.push('', 'Cybercrime helpline: 1930', 'If you already lost money, call 1930.');
  }

  lines.push(
    '',
    `Company verification: ${verification}`,
    '',
    'Forward this warning to friends:',
    `"${shareMessage(result)}"`,
    '',
    'SAFE-LOOKING means no known red flags were detected. It does not guarantee the offer is genuine.'
  );

  return clip(lines.join('\n') + SITE_LINE);
}

export function shareMessage(result) {
  const verdictText =
    result.verdict === 'SAFE-LOOKING' ? 'had no known red flags, but still verify it' : `was marked ${result.verdict}`;
  return `A job or internship offer I received ${verdictText} by Youth Fraud Shield. Do not pay any fee or share OTP, bank or Aadhaar details to a recruiter. Verify on the company's official website first.`;
}

function clip(text) {
  if (text.length <= MAX_MESSAGE_CHARS) return text;
  return `${text.slice(0, MAX_MESSAGE_CHARS - 3)}...`;
}
