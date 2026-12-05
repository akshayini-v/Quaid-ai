import { badRequest } from '../utils/errors.js';

/** Validates req.body against a zod schema and replaces it with the parsed (trimmed) value. */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const first = result.error.issues[0];
      return next(badRequest(first?.message || 'The request is not valid.', 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    return next();
  };
}
