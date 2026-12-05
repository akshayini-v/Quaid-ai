import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { uploadImage, uploadAudio } from '../middleware/upload.js';
import { analysisLimiter } from '../middleware/rateLimit.js';
import { textSchema, urlSchema } from '../utils/schemas.js';
import { analyzeText, analyzeUrl, analyzeImage, analyzeVoice } from '../controllers/analyzeController.js';

const router = Router();

router.use(analysisLimiter);
router.post('/text', validateBody(textSchema), analyzeText);
router.post('/url', validateBody(urlSchema), analyzeUrl);
router.post('/image', uploadImage, analyzeImage);
router.post('/voice', uploadAudio, analyzeVoice);

export default router;
