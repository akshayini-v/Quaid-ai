import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyHost, checkCompany, isFreeEmailDomain } from '../src/services/domainService.js';
import { hostnameFromUrl } from '../src/utils/extractors.js';

test('look-alike spellings with digit substitution are flagged', () => {
  assert.deepEqual(classifyHost('amaz0n-careers.in'), { kind: 'lookalike', brand: 'Amazon' });
});

test('one-letter typos of a brand are flagged as look-alikes', () => {
  assert.equal(classifyHost('amazan-jobs.example').kind, 'lookalike');
});

test('an official domain is recognised, including subdomains', () => {
  assert.deepEqual(classifyHost('careers.amazon.jobs'), { kind: 'official', brand: 'Amazon' });
  assert.deepEqual(classifyHost('infosys.com'), { kind: 'official', brand: 'Infosys' });
});

test('a brand name in an unlisted domain is a warning, not an accusation', () => {
  const result = classifyHost('amazon-hiring-jobs.example', { recruitmentContext: true });
  assert.equal(result.kind, 'brand_unlisted');
  assert.equal(result.recruitmentContext, true);
});

test('unrelated domains are not flagged', () => {
  assert.equal(classifyHost('ridgeway-logistics.com'), null);
  assert.equal(classifyHost('brightpath-tech.example'), null);
});

test('free email providers are detected', () => {
  assert.equal(isFreeEmailDomain('gmail.com'), true);
  assert.equal(isFreeEmailDomain('hallmark-systems.example'), false);
});

test('hostnameFromUrl handles bare domains, schemes and invalid input', () => {
  assert.equal(hostnameFromUrl('www.Example.com/careers'), 'example.com');
  assert.equal(hostnameFromUrl('https://amaz0n-careers.in/apply'), 'amaz0n-careers.in');
  assert.equal(hostnameFromUrl('   '), null);
});

test('company check never marks a company as verified and reports registration as not verified', () => {
  const report = checkCompany({ companyName: 'Hallmark Systems', websiteUrl: 'https://hallmark-systems.example', email: 'hr@gmail.com' });
  assert.equal(report.checks.freeEmailProvider, true);
  assert.equal(report.checks.domainRegistrationAge.status, 'not_verified');
  assert.equal(report.checks.officialWebsiteComparison.status, 'not_verified');
  assert.match(report.note, /not proof/);
});

test('company check reports a look-alike website as a warning', () => {
  const report = checkCompany({ websiteUrl: 'amaz0n-careers.in' });
  assert.deepEqual(report.checks.lookalikeDomain, { brand: 'Amazon' });
  assert.ok(report.indicators.some((i) => i.id === 'DOM-LOOKALIKE'));
});
