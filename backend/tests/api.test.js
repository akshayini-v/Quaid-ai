import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Generous limits so the test run itself is not rate limited.
process.env.RATE_LIMIT_PER_MINUTE = '1000';
process.env.ANALYSIS_RATE_LIMIT_PER_MINUTE = '1000';
process.env.GEMINI_API_KEY = '';
process.env.TWILIO_AUTH_TOKEN = '';

const { createApp } = await import('../src/app.js');
const { __setClientForTests } = await import('../src/services/geminiService.js');

let server;
let base;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function postJson(path, body) {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

test('health reports services without exposing keys', async () => {
  const res = await fetch(`${base}/api/health`);
  const json = await res.json();
  assert.equal(res.status, 200);
  assert.equal(json.data.status, 'ok');
  assert.equal(json.data.services.aiAnalysis.status, 'not_configured');
  assert.equal(JSON.stringify(json).includes('AIza'), false);
});

test('empty text input is rejected with a clear message', async () => {
  const { status, body } = await postJson('/api/analyze/text', { text: '   ' });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.equal(body.error.message, 'Please paste the offer text.');
});

test('very short text is rejected', async () => {
  const { status } = await postJson('/api/analyze/text', { text: 'hi' });
  assert.equal(status, 400);
});

test('text analysis returns a verdict and the rule engine works without AI', async () => {
  const { status, body } = await postJson('/api/analyze/text', {
    text: 'Congratulations! Pay a registration fee of Rs 1,999 to confirm your internship seat.',
  });
  assert.equal(status, 200);
  assert.equal(body.data.verdict, 'SCAM');
  assert.equal(body.data.redFlags.length <= 3, true);
  assert.equal(body.data.detectionMethods.find((m) => m.name.startsWith('AI')).status, 'unavailable');
  assert.match(body.data.disclaimer, /does not guarantee/);
  assert.match(body.data.emergencyNote, /1930/);
});

test('an invalid URL is rejected', async () => {
  for (const url of ['not a url', 'javascript:alert(1)', 'https://user:pass@example.com', 'http://localhost']) {
    const { status, body } = await postJson('/api/analyze/url', { url });
    assert.equal(status, 400, url);
    assert.equal(body.success, false);
  }
});

test('a look-alike URL is analysed without fetching the site', async () => {
  const { status, body } = await postJson('/api/analyze/url', { url: 'amaz0n-careers.in' });
  assert.equal(status, 200);
  assert.equal(body.data.verdict, 'RISKY');
  assert.match(body.data.note, /not opened/);
});

test('an unsupported image upload is rejected', async () => {
  const form = new FormData();
  form.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'offer.txt');
  const res = await fetch(`${base}/api/analyze/image`, { method: 'POST', body: form });
  const json = await res.json();
  assert.equal(res.status, 415);
  assert.equal(json.error.code, 'UNSUPPORTED_FILE');
});

test('a file with a JPEG name but non-image bytes is rejected', async () => {
  const form = new FormData();
  form.append('image', new Blob(['definitely not a jpeg file'], { type: 'image/jpeg' }), 'fake.jpg');
  const res = await fetch(`${base}/api/analyze/image`, { method: 'POST', body: form });
  assert.equal(res.status, 415);
});

test('an unsupported audio upload is rejected', async () => {
  const form = new FormData();
  form.append('audio', new Blob(['x'], { type: 'video/mp4' }), 'clip.mp4');
  const res = await fetch(`${base}/api/analyze/voice`, { method: 'POST', body: form });
  assert.equal(res.status, 415);
});

test('voice analysis reports that AI is not configured instead of failing', async () => {
  const form = new FormData();
  form.append('audio', new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/mpeg' }), 'clip.mp3');
  const res = await fetch(`${base}/api/analyze/voice`, { method: 'POST', body: form });
  const json = await res.json();
  assert.equal(res.status, 503);
  assert.equal(json.error.code, 'AI_NOT_CONFIGURED');
});

test('company check needs at least one field', async () => {
  const { status, body } = await postJson('/api/company/check', { companyName: '', websiteUrl: '' });
  assert.equal(status, 400);
  assert.match(body.error.message, /Enter a company name/);
});

test('company check flags a look-alike website and a free email', async () => {
  const { status, body } = await postJson('/api/company/check', {
    websiteUrl: 'amaz0n-careers.in',
    email: 'hr.amazon.jobs@gmail.com',
  });
  assert.equal(status, 200);
  assert.equal(body.data.checks.freeEmailProvider, true);
  assert.deepEqual(body.data.checks.lookalikeDomain, { brand: 'Amazon' });
});

test('quiz returns questions without answers and grades a submission', async () => {
  const res = await fetch(`${base}/api/quiz/questions`);
  const json = await res.json();
  assert.equal(json.data.questions.length, 5);
  assert.equal(json.data.questions[0].isFake, undefined);

  const submit = await postJson('/api/quiz/submit', {
    answers: json.data.questions.map((q) => ({ questionId: q.id, answer: 'real' })),
  });
  assert.equal(submit.status, 200);
  assert.equal(submit.body.data.total, 5);
});

test('quiz rejects unknown or duplicate questions', async () => {
  const unknown = await postJson('/api/quiz/submit', { answers: [{ questionId: 'nope', answer: 'fake' }] });
  assert.equal(unknown.status, 400);
  const dup = await postJson('/api/quiz/submit', {
    answers: [{ questionId: 'q01', answer: 'fake' }, { questionId: 'q01', answer: 'real' }],
  });
  assert.equal(dup.status, 400);
});

test('an unknown route returns JSON, not HTML', async () => {
  const res = await fetch(`${base}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).success, false);
});

test('invalid JSON returns a clean 400', async () => {
  const res = await fetch(`${base}/api/analyze/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_JSON');
});

test('a failing Gemini call does not break the verdict and does not leak the key', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  __setClientForTests({
    models: {
      generateContent: async () => {
        throw new Error('upstream failure for key=AIzaSyA_fakeSecretKeyForTestingOnly123');
      },
    },
  });
  try {
    const { status, body } = await postJson('/api/analyze/text', {
      text: 'Pay a training fee of Rs 2,000 to start your work-from-home job.',
    });
    assert.equal(status, 200);
    assert.equal(body.data.verdict, 'SCAM');
    const ai = body.data.detectionMethods.find((m) => m.name.startsWith('AI'));
    assert.equal(ai.status, 'unavailable');
    assert.equal(JSON.stringify(body).includes('AIza'), false);
  } finally {
    process.env.GEMINI_API_KEY = '';
    __setClientForTests(null);
  }
});

test('AI can escalate SAFE-LOOKING to RISKY only with a quote from the offer', async () => {
  const offer = 'Hello, we are hiring for a warehouse role. Please bring your friend along for the team lunch.';
  const fake = (quote) => ({
    models: {
      generateContent: async () => ({
        text: JSON.stringify({
          verdictSuggestion: 'RISKY',
          summary: 'Unclear recruitment wording.',
          redFlags: [{ title: 'Vague recruitment wording', quote }],
        }),
      }),
    },
  });
  process.env.GEMINI_API_KEY = 'test-key';
  try {
    __setClientForTests(fake('bring your friend along'));
    let res = await postJson('/api/analyze/text', { text: offer });
    assert.equal(res.body.data.verdict, 'RISKY');

    __setClientForTests(fake('a quote that is not in the offer'));
    res = await postJson('/api/analyze/text', { text: offer });
    assert.equal(res.body.data.verdict, 'SAFE-LOOKING');
  } finally {
    process.env.GEMINI_API_KEY = '';
    __setClientForTests(null);
  }
});

test('the WhatsApp webhook refuses requests when Twilio is not configured', async () => {
  const res = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'Body=hello',
  });
  assert.equal(res.status, 503);
});

test('the WhatsApp demo simulator returns a labelled verdict reply', async () => {
  const { status, body } = await postJson('/api/whatsapp/simulate', {
    message: 'Pay Rs 999 registration fee to join our internship. Limited seats.',
  });
  assert.equal(status, 200);
  assert.equal(body.data.simulated, true);
  assert.match(body.data.label, /DEMO MODE/);
  assert.match(body.data.label, /No real WhatsApp message was sent/);
  assert.match(body.data.reply, /Verdict: SCAM/);
});
