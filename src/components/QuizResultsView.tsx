import { AlertCircle, FileText, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { Difficulty, QuestionCount, QuizQuestion } from '../types/quiz.ts';
import { RichText } from '../utils/formatText.tsx';

interface QuizResultsViewProps {
  questions: QuizQuestion[];
  requestedCount: number;
  numQuestions: QuestionCount;
  userAnswers: Array<number | null>;
  score: number;
  difficulty: Difficulty;
  isLoading: boolean;
  errorMessage: string | null;
  canRetry: boolean;
  onNewQuestions: () => void;
  onRetrySameQuiz: () => void;
  onNewNotes: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function getScoreTier(percentage: number): {
  textColor: string;
  barColor: string;
  message: string;
} {
  if (percentage >= 80) {
    return {
      textColor: 'text-emerald-600',
      barColor: 'bg-emerald-500',
      message: 'Excellent!',
    };
  }
  if (percentage >= 50) {
    return {
      textColor: 'text-orange-500',
      barColor: 'bg-orange-500',
      message: 'Good job, keep practicing',
    };
  }
  return {
    textColor: 'text-rose-600',
    barColor: 'bg-rose-500',
    message: 'Review your notes and try again',
  };
}

export function QuizResultsView({
  questions,
  requestedCount,
  numQuestions,
  userAnswers,
  score,
  difficulty,
  isLoading,
  errorMessage,
  canRetry,
  onNewQuestions,
  onRetrySameQuiz,
  onNewNotes,
}: QuizResultsViewProps) {
  const total = questions.length;
  const wrongCount = total - score;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const tier = getScoreTier(percentage);

  return (
    <div className="animate-fade-slide mx-auto max-w-3xl space-y-6">
      {/* Final Score Summary Card */}
      <section
        aria-labelledby="results-score-heading"
        className="rounded-2xl bg-white p-6 sm:p-9 text-center shadow-[0_12px_36px_-12px_rgba(79,70,229,0.12)]"
      >
        <p className="mb-3 text-xs font-medium text-slate-500">
          Quiz complete · {difficulty}
          {total < requestedCount ? ` · Generated ${total} of ${requestedCount} questions` : ''}
        </p>

        <h2
          id="results-score-heading"
          className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 tracking-tight tabular-nums"
        >
          <span className="text-2xl sm:text-3xl font-semibold text-slate-800">
            {score} / {total} correct,
          </span>
          <span className={`text-4xl sm:text-5xl font-bold ${tier.textColor}`}>
            {percentage}% accuracy
          </span>
        </h2>

        {/* Accuracy Progress Bar */}
        <div
          className="mx-auto mt-5 h-3 w-full max-w-md overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${percentage}% accuracy`}
        >
          <div
            className={`h-full rounded-full transition-transform duration-300 ease-out origin-left ${tier.barColor}`}
            style={{ transform: `scaleX(${percentage / 100})` }}
          />
        </div>

        <p className={`mt-4 text-lg font-semibold ${tier.textColor}`}>
          {tier.message}
        </p>

        {/* Correct, Wrong, and Total Counts */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-medium text-slate-600 tabular-nums">
          <span>
            <strong className="font-semibold text-emerald-700">{score}</strong> correct
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            <strong className="font-semibold text-rose-700">{wrongCount}</strong> wrong
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            <strong className="font-semibold text-slate-900">{total}</strong> total
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            {canRetry && (
              <button
                type="button"
                onClick={onNewQuestions}
                disabled={isLoading}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors duration-200 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNewQuestions}
            disabled={isLoading}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-purple-700 hover:to-blue-700 hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isLoading ? `Writing ${numQuestions} questions...` : 'New questions'}</span>
          </button>

          <button
            type="button"
            onClick={onRetrySameQuiz}
            disabled={isLoading}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-blue-500 hover:bg-blue-50/50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <span>Retry same quiz</span>
          </button>

          <button
            type="button"
            onClick={onNewNotes}
            disabled={isLoading}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-blue-500 hover:bg-blue-50/50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <span>New notes</span>
          </button>
        </div>
      </section>

      {/* Full Question Review */}
      <section aria-labelledby="review-list-heading" className="space-y-4">
        <h3 id="review-list-heading" className="text-base font-semibold text-slate-900">
          Question review
        </h3>

        <div className="space-y-4">
          {questions.map((question, idx) => {
            const pickedIdx = userAnswers[idx];
            const isCorrect = pickedIdx === question.correctIndex;
            const correctOptionText = question.options[question.correctIndex];
            const pickedOptionText = pickedIdx !== null ? question.options[pickedIdx] : null;

            return (
              <article
                key={idx}
                className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_12px_36px_-12px_rgba(79,70,229,0.1)]"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-medium text-slate-500 tabular-nums">
                    Question {idx + 1}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    <span aria-hidden="true" className="text-sm font-bold leading-none">
                      {isCorrect ? '✓' : '✗'}
                    </span>
                    <span>{isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </span>
                </div>

                <h4 className="mb-4 text-[16px] font-semibold leading-snug text-slate-900">
                  <RichText text={question.question} />
                </h4>

                <div className="mb-4 space-y-2 text-sm">
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 ${
                      isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border-rose-200 bg-rose-50 text-rose-950'
                    }`}
                  >
                    <span
                      className={`font-semibold ${
                        isCorrect ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      {isCorrect ? '✓' : '✗'} Your answer:{' '}
                    </span>
                    {pickedIdx !== null && pickedOptionText !== null ? (
                      <span>
                        {OPTION_LETTERS[pickedIdx]}. <RichText text={pickedOptionText} />
                      </span>
                    ) : (
                      <span>No answer selected</span>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-950">
                    <span className="font-semibold text-emerald-800">✓ Correct answer: </span>
                    <span>
                      {OPTION_LETTERS[question.correctIndex]}. <RichText text={correctOptionText} />
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 sm:p-4">
                  <p className="mb-1 text-xs font-semibold text-amber-950">
                    Why this is correct
                  </p>
                  <p className="text-sm leading-relaxed text-amber-950/90">
                    <RichText text={question.explanation} />
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
