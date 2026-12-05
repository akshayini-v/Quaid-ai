import { Router } from 'express';
import { isGeminiConfigured, getGeminiModel } from '../services/geminiService.js';
import { DEFAULT_RULES } from '../services/ruleEngine.js';

const router = Router();

/** Reports which services are configured. It never returns keys or secrets. */
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      time: new Date().toISOString(),
      services: {
        ruleEngine: { status: 'ready', rules: DEFAULT_RULES.length },
        aiAnalysis: isGeminiConfigured()
          ? { status: 'configured', model: getGeminiModel() }
          : { status: 'not_configured', note: 'The rule engine is used alone.' },
        ocr: { status: 'available', engine: 'tesseract (local)' },
        voice: isGeminiConfigured()
          ? { status: 'configured' }
          : { status: 'not_configured', note: 'Needs the AI service.' },
        whatsapp: process.env.TWILIO_AUTH_TOKEN
          ? { status: 'webhook_configured' }
          : { status: 'simulation_only', note: 'Use /api/whatsapp/simulate for the demo.' },
      },
    },
  });
});

export default router;
