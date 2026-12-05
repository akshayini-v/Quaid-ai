import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { hostnameFromUrl } from '../utils/extractors.js';

/**
 * Domain and company checks.
 *
 * Important limits (also shown to users):
 *  - Look-alike and brand checks compare against a small reference list in data/referenceDomains.json.
 *    They are warnings to check, not proof that a company is fraudulent.
 *  - No live registration (WHOIS) or company-registry lookup is performed, so those results
 *    are always reported as "Not verified".
 *  - A matching or valid-looking domain is never presented as a verified company.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const reference = JSON.parse(
  readFileSync(path.join(here, '..', 'data', 'referenceDomains.json'), 'utf8')
);

const FREE_PROVIDERS = new Set(reference.freeEmailProviders);
const BRANDS = reference.brands;
const RECRUITMENT_WORDS = /(career|careers|job|jobs|hiring|hire|recruit|hr|apply|vacancy|vacancies|internship|intern|work)/i;
const LEET = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

export const DOMAIN_WEIGHTS = { lookalike: 3, brandMedium: 2, brandLow: 1, brandFreeEmail: 2 };

function normaliseLeet(value) {
  return value
    .toLowerCase()
    .replace(/[013457@$]/g, (ch) => LEET[ch] ?? ch);
}

function levenshtein(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
    }
  }
  return rows[a.length][b.length];
}

export function isFreeEmailDomain(domain) {
  return Boolean(domain) && FREE_PROVIDERS.has(domain.toLowerCase());
}

export function emailDomain(email) {
  const at = String(email ?? '').lastIndexOf('@');
  return at === -1 ? null : email.slice(at + 1).toLowerCase().trim();
}

function isOfficialFor(host, officialDomains) {
  return officialDomains.some((official) => host === official || host.endsWith(`.${official}`));
}

/**
 * Compares a host with the reference brands.
 * Returns null when nothing notable is found, otherwise a classification.
 */
export function classifyHost(host, { recruitmentContext = false } = {}) {
  if (!host) return null;
  const rawTokens = host.split(/[.\-_]/).filter(Boolean);
  const normTokens = rawTokens.map(normaliseLeet);

  for (const brand of BRANDS) {
    if (isOfficialFor(host, brand.officialDomains)) {
      return { kind: 'official', brand: brand.name };
    }

    const exactName = rawTokens.includes(brand.token);
    const disguised = normTokens.some(
      (t, i) => t === brand.token && rawTokens[i] !== brand.token
    );
    const typo =
      brand.token.length >= 5 &&
      normTokens.some((t) => t !== brand.token && levenshtein(t, brand.token) === 1);

    if (disguised || typo) {
      return { kind: 'lookalike', brand: brand.name };
    }
    if (exactName) {
      return { kind: 'brand_unlisted', brand: brand.name, recruitmentContext };
    }
  }
  return null;
}

function describeLookalike(host, brand) {
  return {
    id: 'DOM-LOOKALIKE',
    severity: 'high',
    weight: DOMAIN_WEIGHTS.lookalike,
    title: `The domain ${host} looks like ${brand}'s domain but is not an official ${brand} domain in our reference list.`,
    detail: 'Look-alike spellings, such as digit substitution or a one-letter change, are a common fraud technique. Check the company through its official website.',
  };
}

function describeBrandUnlisted(host, brand, recruitmentContext) {
  const medium = recruitmentContext;
  return {
    id: 'DOM-BRAND-UNLISTED',
    severity: medium ? 'medium' : 'low',
    weight: medium ? DOMAIN_WEIGHTS.brandMedium : DOMAIN_WEIGHTS.brandLow,
    title: `The domain ${host} uses the name ${brand} but is not in our reference list of official domains.`,
    detail: medium
      ? 'The domain also uses hiring-related words. Official company career pages are usually on the company\'s own domain. This is a warning to check, not proof.'
      : 'This may be a legitimate site. Confirm it through the company\'s official website.',
  };
}

/**
 * Analyses the emails, links and claimed company in an offer.
 * @param {{ text?: string, emails?: string[], urls?: string[], companyName?: string, websiteUrl?: string, email?: string }} input
 */
export function analyzeDomains(input = {}) {
  const text = String(input.text ?? '');
  const emails = [...(input.emails ?? []), ...(input.email ? [input.email] : [])];
  const urls = [...(input.urls ?? []), ...(input.websiteUrl ? [input.websiteUrl] : [])];

  const recruitmentContext = RECRUITMENT_WORDS.test(`${text} ${input.companyName ?? ''}`);
  const claimedText = `${text} ${input.companyName ?? ''}`;

  const hostEntries = [
    ...emails.map((e) => ({ source: 'email', host: emailDomain(e), raw: e })),
    ...urls.map((u) => ({ source: 'link', host: hostnameFromUrl(u), raw: u })),
  ].filter((entry) => entry.host);

  const seen = new Set();
  const indicators = [];
  const domains = [];

  for (const entry of hostEntries) {
    if (seen.has(entry.host)) continue;
    seen.add(entry.host);

    const freeEmail = entry.source === 'email' && isFreeEmailDomain(entry.host);
    const classification = freeEmail ? null : classifyHost(entry.host, { recruitmentContext });
    domains.push({
      host: entry.host,
      source: entry.source,
      freeEmail,
      classification: classification?.kind ?? (freeEmail ? 'free_email' : 'no_reference_match'),
      brand: classification?.brand ?? null,
    });

    if (classification?.kind === 'lookalike') {
      indicators.push(describeLookalike(entry.host, classification.brand));
    } else if (classification?.kind === 'brand_unlisted') {
      indicators.push(describeBrandUnlisted(entry.host, classification.brand, recruitmentContext));
    }
  }

  // A brand named in the offer, sent from a free email account.
  const freeEmails = emails.filter((e) => isFreeEmailDomain(emailDomain(e)));
  if (freeEmails.length) {
    for (const brand of BRANDS) {
      const mention = new RegExp(`\\b${brand.token}\\b`, 'i');
      if (mention.test(claimedText)) {
        indicators.push({
          id: 'DOM-BRAND-FREE-EMAIL',
          severity: 'medium',
          weight: DOMAIN_WEIGHTS.brandFreeEmail,
          title: `The offer names ${brand.name} but is sent from a free email address (${freeEmails[0]}).`,
          detail: 'Companies usually write from their own domain. Verify the recruiter through the official website.',
        });
        break;
      }
    }
  }

  return {
    indicators,
    domains,
    score: indicators.reduce((sum, i) => sum + i.weight, 0),
  };
}

/**
 * Builds the company/domain report used by POST /api/company/check.
 * Every field that needs an external source is reported as "Not verified".
 */
export function checkCompany({ companyName, websiteUrl, email }) {
  const websiteHost = websiteUrl ? hostnameFromUrl(websiteUrl) : null;
  const emailHost = email ? emailDomain(email) : null;
  const analysis = analyzeDomains({
    companyName,
    websiteUrl: websiteUrl || undefined,
    email: email || undefined,
  });

  const websiteClass = websiteHost ? classifyHost(websiteHost) : null;
  const emailClass = emailHost && !isFreeEmailDomain(emailHost) ? classifyHost(emailHost) : null;

  let officialComparison;
  if (!websiteHost) {
    officialComparison = { status: 'not_provided', detail: 'No company website was entered.' };
  } else if (websiteClass?.kind === 'official') {
    officialComparison = {
      status: 'matches_reference_list',
      detail: `${websiteHost} is listed as an official domain for ${websiteClass.brand} in our reference list. This is a reference match only, not a live verification.`,
    };
  } else {
    officialComparison = {
      status: 'not_verified',
      detail: 'No trustworthy live source is connected, so the website could not be compared with an official company record.',
    };
  }

  return {
    checks: {
      domainExtracted: websiteHost ?? emailHost ?? null,
      emailDomain: emailHost,
      freeEmailProvider: emailHost ? isFreeEmailDomain(emailHost) : null,
      lookalikeDomain: websiteClass?.kind === 'lookalike' || emailClass?.kind === 'lookalike'
        ? { brand: websiteClass?.brand ?? emailClass?.brand }
        : null,
      domainRegistrationAge: {
        status: 'not_verified',
        detail: 'No reliable registration data source is connected. Check the domain registration on an official WHOIS service.',
      },
      officialWebsiteComparison: officialComparison,
    },
    indicators: analysis.indicators,
    note: 'A domain mismatch is a warning, not proof that a company is fraudulent. A professional-looking website, HTTPS or a logo does not verify a company.',
  };
}
