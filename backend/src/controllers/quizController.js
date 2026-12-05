import { pickRound, gradeAnswers, knownQuestionIds, ALL_QUESTIONS } from '../services/quizService.js';
import { badRequest } from '../utils/errors.js';

export function getQuizQuestions(req, res) {
  res.json({ success: true, data: { questions: pickRound() } });
}

export function submitQuiz(req, res) {
  const { answers } = req.body;
  const valid = knownQuestionIds(ALL_QUESTIONS);
  const ids = new Set();
  for (const { questionId } of answers) {
    if (!valid.has(questionId)) throw badRequest(`Unknown question: ${questionId}.`, 'UNKNOWN_QUESTION');
    if (ids.has(questionId)) throw badRequest('Each question can be answered only once per round.', 'DUPLICATE_ANSWER');
    ids.add(questionId);
  }
  res.json({ success: true, data: gradeAnswers(answers, ALL_QUESTIONS) });
}
