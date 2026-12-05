import { transcribeAudioWithGemini, isGeminiConfigured } from './geminiService.js';
import { SUPPORTED_AUDIO_TYPES } from '../utils/fileChecks.js';

/**
 * Voice architecture: an audio clip is sent to Gemini for transcription, and the transcript
 * goes through the same detection engine as typed text.
 *
 * This does NOT detect AI-generated or cloned voices. No validated detector is implemented.
 */
export function normaliseAudioMime(mimetype) {
  return SUPPORTED_AUDIO_TYPES[String(mimetype ?? '').toLowerCase()] ?? null;
}

export { isGeminiConfigured };

export function transcribeAudio(buffer, mimetype) {
  const normalised = normaliseAudioMime(mimetype);
  return transcribeAudioWithGemini(buffer, normalised);
}
