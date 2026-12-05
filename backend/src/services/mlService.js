import { z } from 'zod';

/**
 * Client for the Python ML prediction service (youth-fraud-shield-ml/api.py).
 *
 * - Off by default: set ML_SERVICE_URL to enable it.
 * - Short timeout. Any failure returns a status object, so the rule engine keeps working.
 * - The response is validated. A model prediction is one signal only; analysisService decides how much it counts.
 */

const mlResponseSchema = z.object({
  prediction: z.enum(['LEGITIMATE', 'SUSPICIOUS', 'FRAUDULENT']),
  scores: z.record(z.string(), z.number()),
  model: z.string().max(100),
});

const timeoutMs = () => Number(process.env.ML_TIMEOUT_MS) || 4000;

export function isMlConfigured() {
  return Boolean(process.env.ML_SERVICE_URL && process.env.ML_SERVICE_URL.trim());
}

/**
 * @returns {Promise<{status: 'used'|'unavailable'|'failed', prediction?: string, scores?: object, model?: string, reason?: string}>}
 */
export async function predictWithMl(text) {
  if (!isMlConfigured()) {
    return { status: 'unavailable', reason: 'The ML model service is not configured. The rule engine was used alone.' };
  }
  const base = process.env.ML_SERVICE_URL.trim().replace(/\/+$/, '');
  try {
    const response = await fetch(`${base}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(timeoutMs()),
    });
    if (!response.ok) {
      return { status: 'failed', reason: `The ML model service returned status ${response.status}. Rules were used alone.` };
    }
    const parsed = mlResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return { status: 'failed', reason: 'The ML model response was not in the expected format and was ignored.' };
    }
    return { status: 'used', ...parsed.data };
  } catch {
    return { status: 'failed', reason: 'The ML model service could not be reached. Rules were used alone.' };
  }
}
