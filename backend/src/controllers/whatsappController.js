import twilio from 'twilio';
import { analyzeOffer } from '../services/analysisService.js';
import { extractTextFromImage } from '../services/ocrService.js';
import { formatVerdictReply, HELP_TEXT, cleanIncomingText } from '../services/whatsappService.js';
import { detectImageType, IMAGE_LIMIT_BYTES } from '../utils/fileChecks.js';
import { unavailable } from '../utils/errors.js';

const { MessagingResponse } = twilio.twiml;

const GREETINGS = new Set(['hi', 'hello', 'hey', 'start', 'menu', 'help']);
const MAX_MESSAGE_LENGTH = 6000;

/** Builds the URL Twilio signed, so the signature check matches what Twilio sees. */
function webhookUrl(req) {
  if (process.env.PUBLIC_WEBHOOK_URL) return process.env.PUBLIC_WEBHOOK_URL;
  const proto = req.get('x-forwarded-proto') || req.protocol;
  return `${proto}://${req.get('host')}${req.originalUrl}`;
}

async function replyFor({ body, mediaUrl, mediaType }) {
  const message = cleanIncomingText(body);

  if (mediaUrl && mediaType?.startsWith('image/')) {
    return replyForScreenshot(mediaUrl);
  }
  if (mediaUrl && !message) {
    return 'Sorry, we can only read text messages and JPG or PNG screenshots. Please paste the offer text or send a screenshot.';
  }
  if (!message) return HELP_TEXT;
  if (GREETINGS.has(message.toLowerCase())) return HELP_TEXT;
  if (message.length < 10) {
    return 'Please send the full offer text, or a screenshot. Type "help" to see how this works.';
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return 'This message is too long. Please send the main part of the offer (under 6,000 characters).';
  }

  const result = await analyzeOffer({ text: message, inputType: 'text', useAi: true });
  return formatVerdictReply(result);
}

async function replyForScreenshot(mediaUrl) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const response = await fetch(mediaUrl, {
    headers: accountSid && authToken
      ? { Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}` }
      : {},
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    return 'We could not download that screenshot. Please send it again or paste the text.';
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > IMAGE_LIMIT_BYTES || !detectImageType(buffer)) {
    return 'Please send a JPG or PNG screenshot under 5 MB, or paste the offer text.';
  }
  const text = await extractTextFromImage(buffer).catch(() => null);
  if (!text || text.replace(/\s/g, '').length < 10) {
    return 'We could not read text from that screenshot. Please send a clearer image or paste the text.';
  }
  const result = await analyzeOffer({ text, inputType: 'image', extractedText: text, useAi: true });
  return formatVerdictReply(result);
}

/**
 * Twilio WhatsApp webhook. Requests without a valid X-Twilio-Signature are rejected.
 * The signature check needs TWILIO_AUTH_TOKEN, so the webhook stays off until that is configured.
 */
export async function whatsappWebhook(req, res) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    throw unavailable(
      'The WhatsApp webhook is not configured (TWILIO_AUTH_TOKEN is missing). Use the local demo simulator instead.',
      'WHATSAPP_NOT_CONFIGURED'
    );
  }
  const signature = req.get('x-twilio-signature');
  const valid = signature && twilio.validateRequest(authToken, signature, webhookUrl(req), req.body ?? {});
  if (!valid) {
    return res.status(403).type('text/plain').send('Invalid signature');
  }

  const twiml = new MessagingResponse();
  let text;
  try {
    text = await replyFor({
      body: req.body.Body,
      mediaUrl: Number(req.body.NumMedia) > 0 ? req.body.MediaUrl0 : null,
      mediaType: req.body.MediaContentType0,
    });
  } catch (error) {
    console.error('[whatsapp]', error?.message ?? error);
    text = 'Sorry, we could not check this message right now. Please try again in a few minutes.';
  }
  twiml.message(text);
  return res.type('text/xml').send(twiml.toString());
}

/**
 * Local demo simulator. It runs the same analysis as the webhook but sends nothing to WhatsApp.
 * Every response is labelled as a simulation.
 */
export async function whatsappSimulate(req, res) {
  const reply = await replyFor({ body: req.body.message });
  res.json({
    success: true,
    data: {
      simulated: true,
      label: 'DEMO MODE: local simulation. No real WhatsApp message was sent.',
      reply,
    },
  });
}
