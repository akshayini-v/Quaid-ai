import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// Stub for the Python ML service. Its answer is set per test.
let mlAnswer = { prediction: 'LEGITIMATE', scores: { LEGITIMATE: 0.5, SUSPICIOUS: -0.1, FRAUDULENT: -0.4 }, model: 'stub' };
let mlStatus = 200;
let stub;

before(async () => {
  stub = http.createServer((req, res) => {
    if (req.url === '/predict' && req.method === 'POST') {
      res.writeHead(mlStatus, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(mlAnswer));
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve));
  process.env.ML_SERVICE_URL = `http://127.0.0.1:${stub.address().port}`;
});

after(async () => {
  delete process.env.ML_SERVICE_URL;
  await new Promise((resolve) => stub.close(resolve));
});

const { analyzeOffer } = await import('../src/services/analysisService.js');
const { predictWithMl } = await import('../src/services/mlService.js');

const FAKE_FEE = 'Pay a registration fee of Rs 1,999 to confirm your internship seat.';
const LEGIT = 'Summer Internship 2027 - Software Testing, Stillwater Labs Pvt Ltd. Selection: aptitude test, then technical interview. Stipend Rs 15,000 per month. Registration is free.';
const ONE_LOW_FLAG = 'Dear candidate, the internship at Stillwater Labs Pvt Ltd includes an aptitude test and an interview.';

test('ML is off when ML_SERVICE_URL is empty, and the verdict comes from rules only', async () => {
  const saved = process.env.ML_SERVICE_URL;
  delete process.env.ML_SERVICE_URL;
  try {
    const result = await analyzeOffer({ text: FAKE_FEE, inputType: 'text', useAi: false });
    assert.equal(result.verdict, 'SCAM');
    const row = result.detectionMethods.find((m) => m.name === 'ML text model');
    assert.equal(row.status, 'unavailable');
  } finally {
    process.env.ML_SERVICE_URL = saved;
  }
});

test('an unreachable ML service does not break the verdict', async () => {
  const saved = process.env.ML_SERVICE_URL;
  process.env.ML_SERVICE_URL = 'http://127.0.0.1:1';
  try {
    const result = await analyzeOffer({ text: FAKE_FEE, inputType: 'text', useAi: false });
    assert.equal(result.verdict, 'SCAM');
    assert.equal(result.detectionMethods.find((m) => m.name === 'ML text model').status, 'unavailable');
    const ml = await predictWithMl(FAKE_FEE);
    assert.equal(ml.status, 'failed');
  } finally {
    process.env.ML_SERVICE_URL = saved;
  }
});

test('an ML service error status is handled as a failure', async () => {
  mlStatus = 500;
  try {
    const ml = await predictWithMl(LEGIT);
    assert.equal(ml.status, 'failed');
  } finally {
    mlStatus = 200;
  }
});

test('a malformed ML response is ignored', async () => {
  const saved = mlAnswer;
  mlAnswer = { prediction: 'MAYBE', scores: 'nope' };
  try {
    const ml = await predictWithMl(LEGIT);
    assert.equal(ml.status, 'failed');
  } finally {
    mlAnswer = saved;
  }
});

test('ML predicting FRAUDULENT cannot turn a fully clean offer into a warning', async () => {
  mlAnswer = { prediction: 'FRAUDULENT', scores: { FRAUDULENT: 0.9 }, model: 'stub' };
  const result = await analyzeOffer({ text: LEGIT, inputType: 'text', useAi: false });
  assert.equal(result.verdict, 'SAFE-LOOKING');
  assert.equal(result.redFlags.some((f) => f.source === 'ml'), false);
});

test('ML FRAUDULENT plus an existing low-level signal raises SAFE-LOOKING to RISKY, but not to SCAM', async () => {
  mlAnswer = { prediction: 'FRAUDULENT', scores: { FRAUDULENT: 0.9 }, model: 'stub' };
  const result = await analyzeOffer({ text: ONE_LOW_FLAG, inputType: 'text', useAi: false });
  assert.notEqual(result.verdict, 'SCAM');
  assert.equal(result.verdict, 'RISKY');
  const mlFlag = result.redFlags.find((f) => f.source === 'ml');
  assert.ok(mlFlag, 'ML note should be shown');
  assert.match(mlFlag.title, /model prediction, not confirmed evidence/);
});

test('ML can never create SCAM: a rule-based SCAM stays SCAM and ML does not change it', async () => {
  mlAnswer = { prediction: 'LEGITIMATE', scores: { LEGITIMATE: 0.9 }, model: 'stub' };
  const result = await analyzeOffer({ text: FAKE_FEE, inputType: 'text', useAi: false });
  assert.equal(result.verdict, 'SCAM');
});

test('ML is skipped when the caller turns it off', async () => {
  const result = await analyzeOffer({ text: FAKE_FEE, inputType: 'text', useAi: false, useMl: false });
  assert.equal(result.detectionMethods.find((m) => m.name === 'ML text model').status, 'skipped');
});
