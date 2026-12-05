/** An error that is safe to show to the user. Unexpected errors are logged and reported generically. */
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message, code = 'BAD_REQUEST') => new AppError(400, code, message);
export const unsupportedMedia = (message) => new AppError(415, 'UNSUPPORTED_FILE', message);
export const payloadTooLarge = (message) => new AppError(413, 'FILE_TOO_LARGE', message);
export const unavailable = (message, code = 'SERVICE_UNAVAILABLE') => new AppError(503, code, message);

export const unauthorized = (message = 'Please log in to continue.') => new AppError(401, 'UNAUTHORIZED', message);
export const conflict = (message) => new AppError(409, 'CONFLICT', message);
