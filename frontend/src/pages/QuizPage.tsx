import { useState } from 'react';
import { CheckCircle2, XCircle, Trophy, RotateCcw } from 'lucide-react';
import { api, ApiError, type QuizAnswerResult, type QuizQuestion } from '../services/api';

type Phase = 'intro' | 'playing' | 'done';

export default function QuizPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<QuizAnswerResult | null>(null);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startRound = async () => {
    setLoading(true);
    setError(null);
    try {
      const { questions: round } = await api.getQuizRound();
      setQuestions(round);
      setIndex(0);
      setScore(0);
      setFeedback(null);
      setPhase('playing');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const answer = async (choice: 'real' | 'fake') => {
    const question = questions[index];
    if (!question || feedback) return;
    setError(null);
    try {
      const { results } = await api.submitQuizAnswer(question.id, choice);
      const result = results[0];
      setFeedback(result);
      if (result.correct) setScore((s) => s + 1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record that answer. Please try again.');
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setPhase('done');
    } else {
      setIndex((i) => i + 1);
      setFeedback(null);
    }
  };

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="eyebrow">Training</p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Spot the Fake Offer</h1>
        <p className="mt-4 text-muted">
          Read five fictional offers and decide whether each one is real or fake. You get feedback after every answer, with the red flags you should have noticed.
        </p>
        <button type="button" className="btn-primary mt-8" onClick={startRound} disabled={loading}>
          {loading ? 'Loading…' : 'Start a round'}
        </button>
        {error && <p role="alert" className="mt-4 text-sm text-scam">{error}</p>}
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="surface p-8 text-center" aria-labelledby="final-heading">
          <Trophy className="mx-auto text-brand" size={40} aria-hidden="true" />
          <h1 id="final-heading" className="mt-4 text-3xl font-bold text-white">
            Your score: {score} / {questions.length}
          </h1>
          <p className="mt-3 text-muted">
            {score === questions.length
              ? 'Great work. You spotted every fake and real offer.'
              : 'Good practice. Review the red flags you missed, then try another round.'}
          </p>
          <button type="button" className="btn-primary mt-8" onClick={startRound}>
            <RotateCcw size={16} aria-hidden="true" /> Play again
          </button>
        </section>
      </div>
    );
  }

  const question = questions[index];
  const progress = ((index + (feedback ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Question {index + 1} of {questions.length}</span>
        <span>Score: {score}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-panel-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-label="Quiz progress">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
      </div>

      <section className="surface mt-6 p-6 sm:p-8" aria-labelledby="offer-heading">
        <h2 id="offer-heading" className="text-sm font-semibold uppercase tracking-wider text-muted">Is this offer real or fake?</h2>
        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-line bg-ink p-4 font-sans text-base leading-relaxed text-text">{question.offer}</pre>

        {!feedback && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" className="btn-secondary" onClick={() => answer('real')}>
              <CheckCircle2 size={18} className="text-safe" aria-hidden="true" /> Real
            </button>
            <button type="button" className="btn-secondary" onClick={() => answer('fake')}>
              <XCircle size={18} className="text-scam" aria-hidden="true" /> Fake
            </button>
          </div>
        )}

        {feedback && (
          <div role="status" aria-live="polite" className={`mt-6 rounded-xl border p-5 ${feedback.correct ? 'border-safe/40 bg-safe/10' : 'border-scam/40 bg-scam/10'}`}>
            <p className="flex items-center gap-2 text-lg font-bold text-white">
              {feedback.correct ? <CheckCircle2 className="text-safe" size={20} aria-hidden="true" /> : <XCircle className="text-scam" size={20} aria-hidden="true" />}
              {feedback.correct ? 'Correct!' : 'Not quite.'} This offer is {feedback.isFake ? 'fake' : 'real'}.
            </p>
            <p className="mt-2 text-text">{feedback.explanation}</p>
            {feedback.redFlags.length > 0 && (
              <>
                <p className="mt-4 font-semibold text-white">Red flags to notice</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-text">
                  {feedback.redFlags.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </>
            )}
            <button type="button" className="btn-primary mt-5" onClick={next}>
              {index + 1 >= questions.length ? 'See final score' : 'Next question'}
            </button>
          </div>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-scam">{error}</p>}
      </section>
    </div>
  );
}
