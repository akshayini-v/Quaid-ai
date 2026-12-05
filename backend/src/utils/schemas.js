import { z } from 'zod';
import { normaliseEmail, passwordProblem } from '../auth/authService.js';

export const MAX_TEXT_CHARS = 10000;

/** Accepts a bare domain (example.com) or a full URL and returns a normalised http(s) URL, or null. */
export function normaliseWebsite(value) {
  const raw = String(value ?? '').trim();
  if (!raw || /\s/.test(raw)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (url.username || url.password) return null;
    if (!url.hostname.includes('.') || url.hostname.length > 253) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Empty strings from forms become undefined so optional fields stay optional. */
const optionalText = (schema) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());

export const textSchema = z.object({
  text: z
    .string({ error: 'Please paste the offer text.' })
    .trim()
    .min(1, 'Please paste the offer text.')
    .min(10, 'The offer text is too short. Paste the full message (at least 10 characters).')
    .max(MAX_TEXT_CHARS, 'The offer text is too long. Please paste the main part (10,000 characters maximum).'),
  useAi: z.boolean().optional().default(true),
});

export const urlSchema = z.object({
  url: z
    .string({ error: 'Please enter a website address.' })
    .trim()
    .min(1, 'Please enter a website address.')
    .max(2048, 'That address is too long.')
    .transform((value, ctx) => {
      const normalised = normaliseWebsite(value);
      if (!normalised) {
        ctx.addIssue({ code: 'custom', message: 'Enter a valid website address, such as https://example.com' });
        return z.NEVER;
      }
      return normalised;
    }),
});

export const companySchema = z
  .object({
    companyName: optionalText(z.string().trim().max(120, 'The company name is too long.')),
    websiteUrl: optionalText(
      z.string().trim().max(2048).transform((value, ctx) => {
        const normalised = normaliseWebsite(value);
        if (!normalised) {
          ctx.addIssue({ code: 'custom', message: 'Enter a valid website address, such as company.example.' });
          return z.NEVER;
        }
        return normalised;
      })
    ),
    email: optionalText(
      z.string().trim().max(254).refine((v) => EMAIL_RE.test(v), 'Enter a valid email address.')
    ),
  })
  .refine((v) => Boolean(v.companyName || v.websiteUrl || v.email), {
    message: 'Enter a company name, a website or an email address to check.',
  });

export const quizSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().trim().min(1).max(20),
        answer: z.enum(['real', 'fake'], { error: 'Each answer must be "real" or "fake".' }),
      })
    )
    .min(1, 'Send at least one answer.')
    .max(10, 'Too many answers in one round.'),
});

export const simulateSchema = z.object({
  message: z.string({ error: 'Type a message to test.' }).trim().min(1, 'Type a message to test.').max(6000),
});

const emailField = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'That email address is too long.')
  .transform((v) => normaliseEmail(v))
  .refine((v) => EMAIL_RE.test(v), 'Enter a valid email address.');

export const registerSchema = z.object({
  fullName: z
    .string({ error: 'Enter your full name.' })
    .trim()
    .min(2, 'Enter your full name.')
    .max(80, 'Your name is too long (80 characters maximum).'),
  email: emailField,
  password: z
    .string({ error: 'Enter a password.' })
    .min(1, 'Enter a password.')
    .max(200, 'That password is too long.')
    .superRefine((value, ctx) => {
      const problem = passwordProblem(value);
      if (problem) ctx.addIssue({ code: 'custom', message: problem });
    }),
  acceptTerms: z.literal(true, { error: 'Please accept the terms to create an account.' }),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200),
  rememberMe: z.boolean().optional().default(false),
});
