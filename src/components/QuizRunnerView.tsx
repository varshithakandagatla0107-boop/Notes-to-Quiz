import { ArrowRight } from 'lucide-react';
import type { Difficulty, QuizQuestion } from '../types/quiz.ts';
import { RichText } from '../utils/formatText.tsx';

interface QuizRunnerViewProps {
  questions: QuizQuestion[];
  requestedCount: number;
  currentIndex: number;
  selectedOption: number | null;
  score: number;
  difficulty: Difficulty;
  onSelectOption: (optionIndex: number) => void;
  onNext: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizRunnerView({
  questions,
  requestedCount,
  currentIndex,
  selectedOption,
  score,
  difficulty,
  onSelectOption,
  onNext,
}: QuizRunnerViewProps) {
  const currentQuestion = questions[currentIndex];
  const total = questions.length;
  const hasAnswered = selectedOption !== null;
  const isCorrect = selectedOption === currentQuestion.correctIndex;
  const progressPercent = Math.round(((currentIndex + 1) / total) * 100);
  const isLastQuestion = currentIndex === total - 1;

  return (
    <section
      key={currentIndex}
      aria-live="polite"
      className="animate-fade-slide mx-auto max-w-3xl rounded-2xl bg-white p-5 sm:p-8 shadow-[0_12px_36px_-12px_rgba(79,70,229,0.12)]"
    >
      {total < requestedCount && (
        <p className="mb-3 text-xs font-medium text-indigo-700">
          Generated {total} of {requestedCount} questions
        </p>
      )}

      {/* Progress & Score Metadata */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2 font-medium text-slate-700 tabular-nums">
          <span>
            Question {currentIndex + 1} of {total}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="text-slate-500">{difficulty}</span>
        </div>
        <div className="font-mono text-sm font-medium text-indigo-700 tabular-nums">
          Score: {score} / {total}
        </div>
      </div>

      {/* Colorful Gradient Progress Bar */}
      <div
        className="mb-7 h-2.5 w-full overflow-hidden rounded-full bg-indigo-100/80"
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Question ${currentIndex + 1} of ${total}`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-transform duration-300 ease-out origin-left"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>

      {/* Question Prompt */}
      <h2 className="mb-6 text-lg sm:text-xl font-semibold leading-snug text-slate-900">
        <RichText text={currentQuestion.question} />
      </h2>

      {/* Answer Options */}
      <div className="space-y-3" role="group" aria-label="Answer choices">
        {currentQuestion.options.map((optionText, idx) => {
          const isThisCorrect = idx === currentQuestion.correctIndex;
          const isThisSelected = idx === selectedOption;

          let containerClasses =
            'border-slate-200 bg-white text-slate-900 hover:border-blue-500 hover:bg-blue-50/50';
          let letterClasses = 'border-slate-200 bg-slate-50 text-slate-600';
          let statusSymbol: string | null = null;
          let statusText: string | null = null;

          if (hasAnswered) {
            if (isThisCorrect) {
              containerClasses = 'border-emerald-500 bg-emerald-50 text-emerald-950';
              letterClasses = 'border-emerald-600 bg-emerald-600 text-white';
              statusSymbol = '✓';
              statusText = isThisSelected ? 'Correct' : 'Correct answer';
            } else if (isThisSelected) {
              containerClasses = 'border-rose-500 bg-rose-50 text-rose-950';
              letterClasses = 'border-rose-600 bg-rose-600 text-white';
              statusSymbol = '✗';
              statusText = 'Incorrect';
            } else {
              containerClasses = 'border-slate-200 bg-slate-50/70 text-slate-500';
              letterClasses = 'border-slate-200 bg-slate-100 text-slate-400';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnswered}
              onClick={() => onSelectOption(idx)}
              className={`flex min-h-[54px] w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left text-[15px] leading-snug transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default ${containerClasses}`}
            >
              <span
                className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors duration-200 ${letterClasses}`}
              >
                {OPTION_LETTERS[idx]}
              </span>
              <span className="flex-1 pt-0.5">
                <RichText text={optionText} />
              </span>
              {statusSymbol && statusText && (
                <span
                  className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                    isThisCorrect ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  <span aria-hidden="true" className="text-sm font-bold leading-none">
                    {statusSymbol}
                  </span>
                  <span>{statusText}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Warm Light Yellow Explanation Box & Next Action */}
      {hasAnswered && (
        <div className="animate-fade-slide mt-6 space-y-5">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-950">
                Why this is correct
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  isCorrect ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                <span aria-hidden="true">{isCorrect ? '✓' : '✗'}</span>
                <span>
                  {isCorrect
                    ? 'You got it right'
                    : `Correct answer is ${OPTION_LETTERS[currentQuestion.correctIndex]}`}
                </span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-amber-950/90">
              <RichText text={currentQuestion.explanation} />
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-purple-700 hover:to-blue-700 hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <span>{isLastQuestion ? 'View Results' : 'Next'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
