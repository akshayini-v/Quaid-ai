import { AppError } from '../utils/errors.js';

export function notFound(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `No endpoint at ${req.method} ${req.path}.` },
  });
}

/** Converts every error into the same JSON shape. Stack traces and internal details are logged, not returned. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: { code: 'FILE_TOO_LARGE', message: 'The uploaded file is too large.' },
    });
  }
  if (err?.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message: 'The file upload was not accepted. Check the file field name and size.' },
    });
  }
  console.error('[error]', err?.message ?? err);
  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server. Please try again.' },
  });
}
