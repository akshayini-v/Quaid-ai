import express, { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { analysisLimiter } from '../middleware/rateLimit.js';
import { simulateSchema } from '../utils/schemas.js';
import { whatsappWebhook, whatsappSimulate } from '../controllers/whatsappController.js';

const router = Router();
// Twilio posts form-encoded data.
router.post('/webhook', express.urlencoded({ extended: false }), whatsappWebhook);
router.post('/simulate', analysisLimiter, validateBody(simulateSchema), whatsappSimulate);
export default router;
