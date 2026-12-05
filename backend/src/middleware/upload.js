import multer from 'multer';
import { IMAGE_LIMIT_BYTES, AUDIO_LIMIT_BYTES } from '../utils/fileChecks.js';
import { unsupportedMedia } from '../utils/errors.js';

/**
 * In-memory uploads only. Files are never written to disk and are dropped after the request.
 * The MIME check here is a first filter; the controllers also check the file's real signature.
 */
const imageTypes = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const audioTypes = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/m4a',
]);

function makeUpload(fieldName, limits, allowed, message) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: limits, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!allowed.has(file.mimetype)) {
        return cb(unsupportedMedia(message));
      }
      return cb(null, true);
    },
  }).single(fieldName);
}

export const uploadImage = makeUpload(
  'image',
  IMAGE_LIMIT_BYTES,
  imageTypes,
  'Unsupported file type. Please upload a JPG, JPEG or PNG screenshot.'
);

export const uploadAudio = makeUpload(
  'audio',
  AUDIO_LIMIT_BYTES,
  audioTypes,
  'Unsupported audio format. Use MP3, WAV, OGG, WEBM or M4A.'
);
