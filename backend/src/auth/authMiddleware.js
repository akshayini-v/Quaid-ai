import { SESSION_COOKIE, getUserForSession } from './authService.js';
import { unauthorized } from '../utils/errors.js';

/** Reads the session cookie on every request and sets req.user when the session is valid. */
export function attachUser(req, res, next) {
  req.user = getUserForSession(req.cookies?.[SESSION_COOKIE]) ?? null;
  next();
}

/** Blocks the route with 401 unless a valid session exists. */
export function requireAuth(req, res, next) {
  if (!req.user) return next(unauthorized('Please log in to continue.'));
  return next();
}
