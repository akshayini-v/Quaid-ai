import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { companySchema } from '../utils/schemas.js';
import { checkCompanyHandler } from '../controllers/companyController.js';

const router = Router();
router.post('/check', validateBody(companySchema), checkCompanyHandler);
export default router;
