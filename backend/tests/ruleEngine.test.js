import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeOffer } from '../src/services/analysisService.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { offers } = JSON.parse(readFileSync(path.join(here, 'fixtures', 'offers.json'), 'utf8'));

for (const offer of offers) {
  test(`${offer.id} ${offer.label} -> ${offer.expected}`, async () => {
    const result = await analyzeOffer({ text: offer.text, inputType: 'text', useAi: false });
    assert.equal(result.verdict, offer.expected, `flags: ${result.redFlags.map((f) => f.title).join(' | ')}`);
  });
}

test('the engine does not flag every offer: legitimate offers are never SCAM', async () => {
  for (const offer of offers.filter((o) => o.group === 'legit')) {
    const result = await analyzeOffer({ text: offer.text, inputType: 'text', useAi: false });
    assert.notEqual(result.verdict, 'SCAM', offer.id);
  }
});

test('fake offers are never reported as SAFE-LOOKING', async () => {
  for (const offer of offers.filter((o) => o.group === 'fake')) {
    const result = await analyzeOffer({ text: offer.text, inputType: 'text', useAi: false });
    assert.notEqual(result.verdict, 'SAFE-LOOKING', offer.id);
  }
});
