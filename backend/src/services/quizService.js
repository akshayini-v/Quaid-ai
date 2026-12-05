import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const questionsPath = path.join(here, '..', 'data', 'quizQuestions.json');

export const ROUND_SIZE = 5;

export function loadQuestions(filePath = questionsPath) {
  const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  return parsed.questions;
}

const ALL_QUESTIONS = loadQuestions();

function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Picks a round of questions without their answers. */
export function pickRound(questions = ALL_QUESTIONS, size = ROUND_SIZE, random = Math.random) {
  return shuffle(questions, random)
    .slice(0, Math.min(size, questions.length))
    .map(({ id, offer }) => ({ id, offer }));
}

/**
 * Grades answers.
 * @param {Array<{questionId: string, answer: 'real'|'fake'}>} answers
 */
export function gradeAnswers(answers, questions = ALL_QUESTIONS) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const results = answers.map(({ questionId, answer }) => {
    const question = byId.get(questionId);
    const playerSaysFake = answer === 'fake';
    const correct = question.isFake === playerSaysFake;
    return {
      questionId,
      yourAnswer: answer,
      correct,
      isFake: question.isFake,
      redFlags: question.redFlags,
      explanation: question.explanation,
    };
  });
  const score = results.filter((r) => r.correct).length;
  return { score, total: results.length, results };
}

export function knownQuestionIds(questions = ALL_QUESTIONS) {
  return new Set(questions.map((q) => q.id));
}

export { ALL_QUESTIONS };
