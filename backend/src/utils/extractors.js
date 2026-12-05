const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
// Full links, plus bare domains such as "brand-jobs.example". Email domains are excluded by the lookarounds.
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:co\.in|com|in|org|net|io|co|jobs|tech|example|xyz|top|online|site|info|ai|app|us)(?![@\w-])/gi;
const PHONE_RE = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g;
const AMOUNT_RE = /(?:₹|rs\.?|inr)\s?[\d,]+(?:\.\d+)?/gi;

export function collapseWhitespace(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function unique(values) {
  return [...new Set(values)];
}

/** Pulls out emails, links, phone numbers and money amounts for display and domain checks. */
export function extractEntities(text) {
  const source = String(text ?? '');
  return {
    emails: unique((source.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase())),
    urls: unique((source.match(URL_RE) ?? []).map((u) => u.replace(/[.,;:!?)]+$/, ''))),
    phones: unique((source.match(PHONE_RE) ?? []).map((p) => p.replace(/\s|-/g, ''))),
    amounts: unique((source.match(AMOUNT_RE) ?? []).map((a) => collapseWhitespace(a))),
  };
}

/** Returns the lowercase hostname for a URL or bare domain, without a leading "www.", or null. */
export function hostnameFromUrl(value) {
  const raw = collapseWhitespace(value);
  if (!raw) return null;
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    const { hostname } = new URL(withScheme);
    return hostname.toLowerCase().replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}
