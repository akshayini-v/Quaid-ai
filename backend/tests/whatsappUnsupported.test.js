import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import twilio from 'twilio';

process.env.TWILIO_AUTH_TOKEN = 'unsupported-test-token-not-real';
process.env.RATE_LIMIT_PER_MINUTE = '1000';
process.env.ANALYSIS_RATE_LIMIT_PER_MINUTE = '1000';
process.env.GEMINI_API_KEY = '';
process.env.AUTH_DB_PATH = ':memory:';

const { createApp } = await import('../src/app.js');
let server;
let url;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  url = `http://127.0.0.1:${server.address().port}/api/whatsapp/webhook`;
  process.env.PUBLIC_WEBHOOK_URL = url;
});
after(async () => {
  delete process.env.PUBLIC_WEBHOOK_URL;
  await new Promise((resolve) => server.close(resolve));
});

async function send(params) {
  const sig = twilio.getExpectedTwilioSignature(process.env.TWILIO_AUTH_TOKEN, url, params);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Twilio-Signature': sig },
    body: new URLSearchParams(params).toString(),
  });
  return { status: res.status, text: await res.text() };
}

test('an unsupported attachment with no text gets a clear reply, not a crash', async () => {
  const res = await send({ Body: '', NumMedia: '1', MediaUrl0: 'https://example.invalid/a.pdf', MediaContentType0: 'application/pdf' });
  assert.equal(res.status, 200);
  assert.match(res.text, /can only read text messages and JPG or PNG screenshots/);
});

test('a valid signed message with an emoji and forwarding text still gets a verdict', async () => {
  const res = await send({ Body: 'Forwarded many times\nPay Rs 999 registration fee to join today 🙏' });
  assert.equal(res.status, 200);
  assert.match(res.text, /Verdict: SCAM/);
});
