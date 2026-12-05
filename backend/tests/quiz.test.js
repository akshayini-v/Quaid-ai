import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickRound, gradeAnswers, ALL_QUESTIONS } from '../src/services/quizService.js';

test('a round has five questions and never includes answers', () => {
  const round = pickRound();
  assert.equal(round.length, 5);
  for (const q of round) {
    assert.equal(q.isFake, undefined);
    assert.ok(q.offer);
  }
  assert.equal(new Set(round.map((q) => q.id)).size, 5);
});

test('the question bank has both fake and genuine examples', () => {
  assert.ok(ALL_QUESTIONS.some((q) => q.isFake));
  assert.ok(ALL_QUESTIONS.some((q) => !q.isFake));
});

test('grading counts correct answers and returns explanations', () => {
  const fakeId = ALL_QUESTIONS.find((q) => q.isFake).id;
  const realId = ALL_QUESTIONS.find((q) => !q.isFake).id;
  const graded = gradeAnswers([
    { questionId: fakeId, answer: 'fake' },
    { questionId: realId, answer: 'fake' },
  ]);
  assert.equal(graded.total, 2);
  assert.equal(graded.score, 1);
  assert.equal(graded.results[1].correct, false);
  assert.ok(graded.results[1].explanation);
});
