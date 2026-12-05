import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { getDb } from './db.js';

/**
 * Accounts and sessions.
 * - Passwords are stored only as bcrypt hashes.
 * - Session tokens are random; only their SHA-256 hash is stored, so a leaked database cannot be used to log in.
 */
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // "Remember me" on
export const SHORT_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // "Remember me" off
const BCRYPT_ROUNDS = 12;
// Used to keep login timing similar when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-for-timing', BCRYPT_ROUNDS);

export const SESSION_COOKIE = 'yfs_session';

export function normaliseEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function createUser(email, password, fullName, termsAcceptedAt) {
  const hash = bcrypt.hashSync(password, BCRYPT_ROUNDS);
  const result = getDb()
    .prepare('INSERT INTO users (email, password_hash, full_name, terms_accepted_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(email, hash, fullName, termsAcceptedAt, new Date().toISOString());
  return { id: Number(result.lastInsertRowid), email, fullName };
}

export function findUserByEmail(email) {
  return getDb().prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email) ?? null;
}

export function verifyCredentials(email, password) {
  const user = getDb().prepare('SELECT id, email, full_name, password_hash FROM users WHERE email = ?').get(email) ?? null;
  const ok = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);
  return user && ok ? { id: user.id, email: user.email, fullName: user.full_name } : null;
}

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function createSession(userId, ttlMs = SESSION_TTL_MS) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + ttlMs;
  getDb()
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(hashToken(token), userId, expiresAt, new Date().toISOString());
  return { token, expiresAt };
}

/** Returns the user for a valid, unexpired session token, otherwise null. */
export function getUserForSession(token) {
  if (!token || typeof token !== 'string' || token.length > 200) return null;
  const row = getDb()
    .prepare(`SELECT users.id, users.email, users.full_name, sessions.expires_at
              FROM sessions JOIN users ON users.id = sessions.user_id
              WHERE sessions.token_hash = ?`)
    .get(hashToken(token));
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteSession(token);
    return null;
  }
  return { id: row.id, email: row.email, fullName: row.full_name };
}

export function deleteSession(token) {
  if (!token) return;
  getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function deleteExpiredSessions() {
  getDb().prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
}

/** Password rules: 8 to 72 characters (bcrypt's limit), with at least one letter and one number. */
export function passwordProblem(password) {
  if (password.length < 8) return 'Use at least 8 characters for your password.';
  if (Buffer.byteLength(password, 'utf8') > 72) return 'Use a shorter password (72 bytes maximum).';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Your password needs at least one letter and one number.';
  }
  return null;
}
