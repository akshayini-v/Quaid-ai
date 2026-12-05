import { createUser, createSession, deleteSession, verifyCredentials, findUserByEmail, SESSION_COOKIE, SESSION_TTL_MS, SHORT_SESSION_TTL_MS } from '../auth/authService.js';
import { conflict, AppError } from '../utils/errors.js';

const cookieBase = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.COOKIE_SECURE === 'true',
  path: '/',
});

/**
 * Starts a session. With "Remember me" the cookie and session last 7 days.
 * Without it, the session lasts 12 hours and the cookie ends with the browser session.
 */
function startSession(res, userId, rememberMe) {
  const ttl = rememberMe ? SESSION_TTL_MS : SHORT_SESSION_TTL_MS;
  const { token } = createSession(userId, ttl);
  res.cookie(SESSION_COOKIE, token, rememberMe ? { ...cookieBase(), maxAge: ttl } : cookieBase());
}

const publicUser = (u) => ({ email: u.email, fullName: u.fullName ?? null });

export function register(req, res) {
  const { fullName, email, password } = req.body;
  if (findUserByEmail(email)) {
    throw conflict('An account with this email already exists. Try logging in.');
  }
  let user;
  try {
    user = createUser(email, password, fullName, new Date().toISOString());
  } catch (error) {
    // A parallel registration with the same email hits the UNIQUE constraint.
    if (String(error?.message).includes('UNIQUE')) throw conflict('An account with this email already exists. Try logging in.');
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not create the account. Please try again.');
  }
  // New accounts are remembered by default, so the user stays signed in after the first visit.
  startSession(res, user.id, true);
  res.status(201).json({ success: true, data: { user: publicUser(user) } });
}

export function login(req, res) {
  const { email, password, rememberMe } = req.body;
  const user = verifyCredentials(email, password);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  startSession(res, user.id, rememberMe);
  res.json({ success: true, data: { user: publicUser(user) } });
}

export function logout(req, res) {
  deleteSession(req.cookies?.[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, cookieBase());
  res.json({ success: true, data: { loggedOut: true } });
}

export function me(req, res) {
  if (!req.user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Please log in to continue.');
  }
  res.json({ success: true, data: { user: publicUser(req.user) } });
}
