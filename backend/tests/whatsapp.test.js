import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import twilio from 'twilio';

const AUTH_TOKEN = 'test-twilio-token-not-real';
process.env.TWILIO_AUTH_TOKEN = AUTH_TOKEN;
process.env.RATE_LIMIT_PER_MINUTE = '1000';
process.env.ANALYSIS_RATE_LIMIT_PER_MINUTE = '1000';
process.env.GEMINI_API_KEY = '';

const { createApp } = await import('../src/app.js');
const { __setClientForTests } = await import('../src/services/geminiService.js');

let server;
let base;
let webhookUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
  webhookUrl = `${base}/api/whatsapp/webhook`;
  // The signature must be computed over the exact public URL Twilio calls.
  process.env.PUBLIC_WEBHOOK_URL = webhookUrl;
});

after(async () => {
  delete process.env.PUBLIC_WEBHOOK_URL;
  process.env.GEMINI_API_KEY = '';
  __setClientForTests(null);
  await new Promise((resolve) => server.close(resolve));
});

/** Posts a form-encoded message the way Twilio does. */
async function postWebhook(params, { signWith = AUTH_TOKEN, omitSignature = false } = {}) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (!omitSignature) {
    headers['X-Twilio-Signature'] = twilio.getExpectedTwilioSignature(signWith, webhookUrl, params);
  }
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers,
    body: new URLSearchParams(params).toString(),
  });
  return { status: res.status, type: res.headers.get('content-type'), text: await res.text() };
}

const message = (Body) => ({
  From: 'whatsapp:+910000000000',
  To: 'whatsapp:+14155238886',
  Body,
  NumMedia: '0',
});

test('a valid signed fake internship with a registration fee gets a SCAM reply in the agreed format', async () => {
  const res = await postWebhook(
    message('Congratulations! You are selected for our internship. Pay a registration fee of Rs 1,999 to confirm your seat.')
  );
  assert.equal(res.status, 200);
  assert.match(res.type, /text\/xml/);
  assert.match(res.text, /<Response>/);
  assert.match(res.text, /YOUTH FRAUD SHIELD/);
  assert.match(res.text, /Verdict: SCAM/);
  assert.match(res.text, /Why we flagged it:/);
  assert.match(res.text, /1\. /);
  assert.match(res.text, /Recommended action:/);
  assert.match(res.text, /If you already lost money, call 1930\./);
  assert.match(res.text, /Company verification: NOT VERIFIED/);
  assert.match(res.text, /Risk: HIGH/);
  assert.match(res.text, /Cybercrime helpline: 1930/);
  assert.match(res.text, /Forward this warning to friends/);
});

test('a suspicious work-from-home offer with an activation deposit gets SCAM', async () => {
  const res = await postWebhook(
    message('Work from home and earn Rs 3,000 per day by liking YouTube videos. Deposit Rs 500 to activate your account. Message us only on Telegram.')
  );
  assert.equal(res.status, 200);
  assert.match(res.text, /Verdict: SCAM/);
});

test('a legitimate-looking internship is not labelled SCAM and has no 1930 line', async () => {
  const res = await postWebhook(
    message('Summer Internship 2027 - Software Testing, Stillwater Labs Pvt Ltd. Selection: online aptitude test, then technical interview. Stipend Rs 15,000 per month. Registration is free.')
  );
  assert.equal(res.status, 200);
  assert.match(res.text, /Verdict: SAFE-LOOKING/);
  assert.doesNotMatch(res.text, /call 1930/);
});

test('forwarding markers are removed before the offer is analysed', async () => {
  const res = await postWebhook(
    message('Forwarded many times\nPay Rs 999 registration fee to join our internship today.')
  );
  assert.match(res.text, /Verdict: SCAM/);
});

test('an empty message gets the help text, not an error', async () => {
  const res = await postWebhook(message('   '));
  assert.equal(res.status, 200);
  assert.match(res.text, /Forward or paste a job or internship offer/);
});

test('a very short message asks for the full offer', async () => {
  const res = await postWebhook(message('hi there'));
  assert.equal(res.status, 200);
  assert.match(res.text, /Please send the full offer text/);
});

test('a request with no signature is rejected', async () => {
  const res = await postWebhook(message('Pay a registration fee to join.'), { omitSignature: true });
  assert.equal(res.status, 403);
});

test('a request signed with the wrong token is rejected', async () => {
  const res = await postWebhook(message('Pay a registration fee to join.'), { signWith: 'attacker-token' });
  assert.equal(res.status, 403);
});

test('a non-image media attachment is not downloaded; the text is analysed instead', async () => {
  const originalFetch = globalThis.fetch;
  let downloads = 0;
  globalThis.fetch = (url, init) => {
    if (String(url).includes('example.invalid')) downloads += 1;
    return originalFetch(url, init);
  };
  try {
    const res = await postWebhook({
      ...message('Pay a training fee of Rs 2,000 to start this job.'),
      NumMedia: '1',
      MediaUrl0: 'https://example.invalid/file.pdf',
      MediaContentType0: 'application/pdf',
    });
    assert.equal(res.status, 200);
    assert.equal(downloads, 0);
    assert.match(res.text, /Verdict: SCAM/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('if Gemini fails, the WhatsApp reply still comes from the rule engine', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  __setClientForTests({
    models: {
      generateContent: async () => {
        throw new Error('simulated Gemini outage');
      },
    },
  });
  try {
    const res = await postWebhook(
      message('Pay a registration fee of Rs 1,999 to confirm your seat for this internship.')
    );
    assert.equal(res.status, 200);
    assert.match(res.text, /Verdict: SCAM/);
  } finally {
    process.env.GEMINI_API_KEY = '';
    __setClientForTests(null);
  }
});

test('an unexpected internal error returns a friendly TwiML reply, not a crash', async () => {
  const originalFetch = globalThis.fetch;
  process.env.TWILIO_ACCOUNT_SID = 'ACtest';
  // Only the media download fails; the test's own request still goes through.
  globalThis.fetch = (url, init) => {
    if (String(url).includes('twilio.example')) throw new Error('network down');
    return originalFetch(url, init);
  };
  try {
    const res = await postWebhook({
      ...message('Please check this screenshot'),
      NumMedia: '1',
      MediaUrl0: 'https://api.twilio.example/media/1',
      MediaContentType0: 'image/png',
    });
    assert.equal(res.status, 200);
    assert.match(res.text, /Sorry, we could not check this message right now/);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.TWILIO_ACCOUNT_SID;
  }
});
