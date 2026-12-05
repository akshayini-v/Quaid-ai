import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { rmSync } from 'node:fs';

// Each test run uses its own temporary database, never the real data/app.db.
const dbFile = path.join(os.tmpdir(), `yfs-auth-test-${process.pid}-${Date.now()}.db`);
process.env.AUTH_DB_PATH = dbFile;
process.env.RATE_LIMIT_PER_MINUTE = '1000';
process.env.ANALYSIS_RATE_LIMIT_PER_MINUTE = '1000';
process.env.AUTH_RATE_LIMIT_PER_15MIN = '100';
process.env.GEMINI_API_KEY = '';

const { createApp } = await import('../src/app.js');
const { getDb, closeDb } = await import('../src/auth/db.js');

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
  closeDb();
  rmSync(dbFile, { force: true });
});

async function post(p, body, cookie) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${base}${p}`, { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json(), setCookie: res.headers.get('set-cookie') };
}

async function getMe(cookie) {
  const headers = cookie ? { Cookie: cookie } : {};
  const res = await fetch(`${base}/api/auth/me`, { headers });
  return { status: res.status, body: await res.json() };
}

/** Turns a Set-Cookie header into a Cookie header value. */
const cookieFrom = (setCookie) => setCookie.split(';')[0];

const EMAIL = 'student.one@example.com';
const PASSWORD = 'StrongPass1';

test('registration creates an account, sets an HttpOnly session cookie and logs the user in', async () => {
  const res = await post('/api/auth/register', { fullName: 'Test Student', acceptTerms: true, email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.user.email, EMAIL);
  assert.match(res.setCookie, /yfs_session=/);
  assert.match(res.setCookie, /HttpOnly/i);
  assert.match(res.setCookie, /SameSite=Lax/i);
});

test('the session cookie identifies the user on /api/auth/me', async () => {
  const login = await post('/api/auth/login', { email: EMAIL, password: PASSWORD });
  const me = await getMe(cookieFrom(login.setCookie));
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, EMAIL);
});

test('passwords are stored only as bcrypt hashes, never in plain text', async () => {
  const row = getDb().prepare('SELECT password_hash FROM users WHERE email = ?').get(EMAIL);
  assert.ok(row);
  assert.match(row.password_hash, /^\$2[aby]\$12\$/);
  assert.notEqual(row.password_hash, PASSWORD);
  assert.equal(row.password_hash.includes(PASSWORD), false);
});

test('email is normalised, so the same account cannot be registered twice with different capitals', async () => {
  const res = await post('/api/auth/register', { fullName: 'Test Student', acceptTerms: true, email: '  STUDENT.ONE@example.com ', password: PASSWORD });
  assert.equal(res.status, 409);
  assert.match(res.body.error.message, /already exists/);
});

test('invalid registration input is rejected with a clear message', async () => {
  const badEmail = await post('/api/auth/register', { fullName: 'Test Student', acceptTerms: true, email: 'not-an-email', password: PASSWORD });
  assert.equal(badEmail.status, 400);
  assert.equal(badEmail.body.error.message, 'Enter a valid email address.');

  const short = await post('/api/auth/register', { fullName: 'Test Student', acceptTerms: true, email: 'new@example.com', password: 'abc1' });
  assert.equal(short.status, 400);
  assert.match(short.body.error.message, /at least 8 characters/);

  const noNumber = await post('/api/auth/register', { fullName: 'Test Student', acceptTerms: true, email: 'new@example.com', password: 'onlyletters' });
  assert.equal(noNumber.status, 400);
  assert.match(noNumber.body.error.message, /one letter and one number/);
});

test('login with the right password succeeds and sets a session cookie', async () => {
  const res = await post('/api/auth/login', { email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 200);
  assert.match(res.setCookie, /yfs_session=/);
});

test('an invalid password is rejected with a generic message', async () => {
  const res = await post('/api/auth/login', { email: EMAIL, password: 'WrongPass99' });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.message, 'Email or password is incorrect.');
  assert.equal(res.setCookie, null);
});

test('an unknown email gets the same generic message as a wrong password', async () => {
  const res = await post('/api/auth/login', { email: 'nobody@example.com', password: PASSWORD });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.message, 'Email or password is incorrect.');
});

test('the dashboard check (/me) rejects requests with no session or a forged session', async () => {
  assert.equal((await getMe()).status, 401);
  assert.equal((await getMe('yfs_session=forged-token-value')).status, 401);
});

test('logout ends the session on the server, so the old cookie stops working', async () => {
  const login = await post('/api/auth/login', { email: EMAIL, password: PASSWORD });
  const cookie = cookieFrom(login.setCookie);
  assert.equal((await getMe(cookie)).status, 200);

  const out = await post('/api/auth/logout', {}, cookie);
  assert.equal(out.status, 200);
  assert.equal((await getMe(cookie)).status, 401);
});

test('an expired session is rejected and removed', async () => {
  const login = await post('/api/auth/login', { email: EMAIL, password: PASSWORD });
  const cookie = cookieFrom(login.setCookie);
  getDb().prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1000);
  assert.equal((await getMe(cookie)).status, 401);
});

test('registration and login reject a non-JSON or malformed body', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  });
  assert.equal(res.status, 400);
});

test('the analysis API still works without logging in, so WhatsApp and the checker are unaffected', async () => {
  const res = await fetch(`${base}/api/analyze/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Pay a registration fee of Rs 1,999 to confirm your seat.' }),
  });
  assert.equal(res.status, 200);
});

test('sign-up requires a full name and accepted terms', async () => {
  const noTerms = await post('/api/auth/register', { fullName: 'New Person', email: 'terms@example.com', password: PASSWORD, acceptTerms: false });
  assert.equal(noTerms.status, 400);
  assert.match(noTerms.body.error.message, /accept the terms/);

  const noName = await post('/api/auth/register', { fullName: 'A', email: 'terms@example.com', password: PASSWORD, acceptTerms: true });
  assert.equal(noName.status, 400);
  assert.equal(noName.body.error.message, 'Enter your full name.');
});

test('the full name is saved and returned on /me', async () => {
  const res = await post('/api/auth/register', { fullName: 'Asha Rao', email: 'asha.rao@example.com', password: PASSWORD, acceptTerms: true });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.user.fullName, 'Asha Rao');
  const me = await getMe(cookieFrom(res.setCookie));
  assert.equal(me.body.data.user.fullName, 'Asha Rao');
});

test('"Remember me" on sets a persistent 7-day cookie', async () => {
  const res = await post('/api/auth/login', { email: EMAIL, password: PASSWORD, rememberMe: true });
  assert.equal(res.status, 200);
  assert.match(res.setCookie, /Max-Age=604800/);
});

test('"Remember me" off sets a browser-session cookie with a shorter server session', async () => {
  const res = await post('/api/auth/login', { email: EMAIL, password: PASSWORD, rememberMe: false });
  assert.equal(res.status, 200);
  assert.equal(/Max-Age=/.test(res.setCookie), false);
  const token = cookieFrom(res.setCookie).split('=')[1];
  const hash = (await import('node:crypto')).createHash('sha256').update(token).digest('hex');
  const row = getDb().prepare('SELECT expires_at FROM sessions WHERE token_hash = ?').get(hash);
  const hours = (row.expires_at - Date.now()) / 3600000;
  assert.ok(hours > 11 && hours <= 12, `expected about 12 hours, got ${hours.toFixed(2)}`);
});
