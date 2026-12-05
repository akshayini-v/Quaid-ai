/** Identifies JPEG and PNG files from their first bytes, not from the file name or client MIME type. */
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 8) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (pngSignature.every((byte, i) => buffer[i] === byte)) return 'image/png';
  return null;
}

/** Audio MIME types accepted for transcription. */
export const SUPPORTED_AUDIO_TYPES = {
  'audio/mpeg': 'audio/mp3',
  'audio/mp3': 'audio/mp3',
  'audio/wav': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/ogg': 'audio/ogg',
  'audio/webm': 'audio/webm',
  'audio/mp4': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
};

export const IMAGE_LIMIT_BYTES = 5 * 1024 * 1024;
export const AUDIO_LIMIT_BYTES = 10 * 1024 * 1024;
