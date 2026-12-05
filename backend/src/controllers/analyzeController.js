import { analyzeOffer } from '../services/analysisService.js';
import { extractTextFromImage } from '../services/ocrService.js';
import { transcribeAudio, normaliseAudioMime, isGeminiConfigured } from '../services/voiceService.js';
import { detectImageType } from '../utils/fileChecks.js';
import { badRequest, unsupportedMedia, unavailable, AppError } from '../utils/errors.js';

export async function analyzeText(req, res) {
  const { text, useAi } = req.body;
  const result = await analyzeOffer({ text, inputType: 'text', useAi });
  res.json({ success: true, data: result });
}

export async function analyzeUrl(req, res) {
  const { url } = req.body;
  const result = await analyzeOffer({
    text: url,
    inputType: 'url',
    websiteUrl: url,
    aiOutcome: {
      status: 'skipped',
      reason: 'Only the web address was checked. AI analysis needs offer text, so it was not run.',
    },
  });
  res.json({
    success: true,
    data: {
      ...result,
      note: 'The website was not opened. Only its address was analysed. Use a website check only as a starting point.',
    },
  });
}

export async function analyzeImage(req, res) {
  if (!req.file) throw badRequest('Upload a JPG, JPEG or PNG screenshot.', 'NO_FILE');

  const imageType = detectImageType(req.file.buffer);
  if (!imageType) {
    throw unsupportedMedia('The file is not a valid JPG, JPEG or PNG image.');
  }

  let extracted;
  try {
    extracted = await extractTextFromImage(req.file.buffer);
  } catch (error) {
    console.error('[ocr]', error?.message ?? error);
    throw unavailable('Text reading (OCR) is not available right now. Paste the offer text instead.', 'OCR_UNAVAILABLE');
  }
  // The image is not stored. Only the extracted text is kept, and only for this request.
  if (extracted.replace(/\s/g, '').length < 10) {
    throw new AppError(422, 'OCR_NO_TEXT', 'We could not read enough text from this screenshot. Try a clearer image or paste the text.');
  }

  const result = await analyzeOffer({ text: extracted, inputType: 'image', extractedText: extracted });
  res.json({ success: true, data: result });
}

export async function analyzeVoice(req, res) {
  if (!req.file) throw badRequest('Upload an audio clip (MP3, WAV, OGG, WEBM or M4A).', 'NO_FILE');
  if (!normaliseAudioMime(req.file.mimetype)) {
    throw unsupportedMedia('Unsupported audio format. Use MP3, WAV, OGG, WEBM or M4A.');
  }
  if (!isGeminiConfigured()) {
    throw unavailable('Voice checks need the AI service, which is not configured on this server. Paste the transcript as text instead.', 'AI_NOT_CONFIGURED');
  }

  const transcript = await transcribeAudio(req.file.buffer, req.file.mimetype);
  if (transcript.status !== 'used') {
    throw unavailable(transcript.reason || 'The audio could not be transcribed right now.', 'TRANSCRIPTION_FAILED');
  }
  if (!transcript.transcript || transcript.transcript.length < 10) {
    throw new AppError(422, 'NO_SPEECH', 'No speech was found in this clip. Try a clearer recording.');
  }

  const result = await analyzeOffer({
    text: transcript.transcript,
    inputType: 'voice',
    extractedText: transcript.transcript,
  });
  res.json({ success: true, data: result });
}
