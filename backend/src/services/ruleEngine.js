import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { extractEntities, collapseWhitespace } from '../utils/extractors.js';

/**
 * Rule-based detection for fake job and internship offers.
 *
 * Rules live in data/jobScamRules.json. Three rule types are supported:
 *  - pattern:   any trigger match is a hit.
 *  - proximity: a trigger match is a hit only if `mustAlsoMatch` appears within `window` characters.
 *  - absence:   the trigger matches and none of the `unless` patterns appear anywhere in the text.
 * Every hit is cancelled when a `suppressIf` pattern appears within SUPPRESS_WINDOW characters
 * of the trigger, which keeps harmless wording (for example "registration is free") from being flagged.
 */

const SUPPRESS_WINDOW = 60;
export const SEVERITY_WEIGHTS = { low: 1, medium: 2, high: 3, critical: 5 };
const AMOUNT_RE = /(?:₹|rs\.?|inr)\s?[\d,]+(?:\.\d+)?/i;

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultRulesPath = path.join(here, '..', 'data', 'jobScamRules.json');

function compileRule(rule) {
  const flags = 'i';
  return {
    ...rule,
    triggerRe: rule.trigger ? new RegExp(rule.trigger, `g${flags}`) : null,
    triggerTestRe: rule.trigger ? new RegExp(rule.trigger, flags) : null,
    mustRe: rule.mustAlsoMatch ? new RegExp(rule.mustAlsoMatch, flags) : null,
    suppressRe: rule.suppressIf ? new RegExp(rule.suppressIf, flags) : null,
    unlessRe: rule.unless ? new RegExp(rule.unless, flags) : null,
  };
}

export function loadRules(rulesPath = defaultRulesPath) {
  const parsed = JSON.parse(readFileSync(rulesPath, 'utf8'));
  return parsed.rules.map(compileRule);
}

function renderRedFlag(template, evidence) {
  return template.replace('{evidence}', evidence);
}

function surroundingWindow(text, index, length, size) {
  const start = Math.max(0, index - size);
  const end = Math.min(text.length, index + length + size);
  return text.slice(start, end);
}

function findAmountNear(text, index, length) {
  const around = surroundingWindow(text, index, length, 40);
  const match = around.match(AMOUNT_RE);
  return match ? collapseWhitespace(match[0]) : null;
}

function buildEvidence(rule, text, index, matchedText) {
  const evidence = collapseWhitespace(matchedText);
  if (rule.category === 'payment_request') {
    const amount = findAmountNear(text, index, matchedText.length);
    if (amount) return `${amount} ${evidence}`;
  }
  return evidence;
}

function toMatch(rule, evidence) {
  return {
    id: rule.id,
    category: rule.category,
    severity: rule.severity,
    weight: SEVERITY_WEIGHTS[rule.severity] ?? 1,
    redFlag: renderRedFlag(rule.redFlag, evidence),
    explanation: rule.explanation,
    recommendedAction: rule.recommendedAction,
    evidence,
  };
}

function isSuppressed(rule, text, index, length) {
  if (!rule.suppressRe) return false;
  return rule.suppressRe.test(surroundingWindow(text, index, length, SUPPRESS_WINDOW));
}

function evaluateRule(rule, text) {
  if (rule.type === 'absence') {
    const trigger = rule.triggerTestRe.exec(text);
    if (!trigger) return null;
    if (rule.unlessRe && rule.unlessRe.test(text)) return null;
    return toMatch(rule, collapseWhitespace(trigger[0]));
  }

  if (!rule.triggerRe) return null;
  rule.triggerRe.lastIndex = 0;
  for (const m of text.matchAll(rule.triggerRe)) {
    const index = m.index;
    const length = m[0].length;

    if (rule.type === 'proximity') {
      const near = surroundingWindow(text, index, length, rule.window ?? 100);
      if (!rule.mustRe || !rule.mustRe.test(near)) continue;
    }

    if (isSuppressed(rule, text, index, length)) continue;

    return toMatch(rule, buildEvidence(rule, text, index, m[0]));
  }
  return null;
}

/**
 * Runs every rule against the text.
 * @param {string} rawText
 * @param {Array} rules compiled rules (defaults to the bundled rule file)
 */
export function runRuleEngine(rawText, rules = DEFAULT_RULES) {
  const text = collapseWhitespace(String(rawText ?? ''));
  const matches = [];
  for (const rule of rules) {
    const hit = evaluateRule(rule, text);
    if (hit) matches.push(hit);
  }
  matches.sort((a, b) => b.weight - a.weight);

  const score = matches.reduce((sum, m) => sum + m.weight, 0);
  const hasCritical = matches.some((m) => m.severity === 'critical');

  return {
    rulesChecked: rules.length,
    matches,
    score,
    hasCritical,
    entities: extractEntities(text),
  };
}

export const DEFAULT_RULES = loadRules();
