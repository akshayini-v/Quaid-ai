import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { quizSubmitSchema } from '../utils/schemas.js';
import { getQuizQuestions, submitQuiz } from '../controllers/quizController.js';

const router = Router();
router.get('/questions', getQuizQuestions);
router.post('/submit', validateBody(quizSubmitSchema), submitQuiz);
export default router;
