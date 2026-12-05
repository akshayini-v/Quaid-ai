import rateLimit from 'express-rate-limit';

const windowMs = 60 * 1000;
const jsonResponse = (message) => ({ success: false, error: { code: 'RATE_LIMITED', message } });

/** General limit for the whole API. */
export const apiLimiter = rateLimit({
  windowMs,
  limit: Number(process.env.RATE_LIMIT_PER_MINUTE) || 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(jsonResponse('Too many requests. Please wait a minute and try again.')),
});

/** Stricter limit for expensive analysis endpoints (AI, OCR, transcription). */
export const analysisLimiter = rateLimit({
  windowMs,
  limit: Number(process.env.ANALYSIS_RATE_LIMIT_PER_MINUTE) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(jsonResponse('Too many analysis requests. Please wait a minute and try again.')),
});

/** Stricter limit for login and registration, to slow down password guessing. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_PER_15MIN) || 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(jsonResponse('Too many login attempts. Please wait 15 minutes and try again.')),
});
