import React, { useRef } from 'react';
import { AlertCircle, BookOpen, Info, Loader2, Upload } from 'lucide-react';
import type { Difficulty, QuestionCount } from '../types/quiz.ts';

interface NotesSetupViewProps {
  notes: string;
  charCount: number;
  wordCount: number;
  maxChars: number;
  numQuestions: QuestionCount;
  difficulty: Difficulty;
  isLoading: boolean;
  errorMessage: string | null;
  canRetry: boolean;
  trimNotice: string | null;
  onNotesChange: (value: string) => void;
  onFileUpload: (file: File) => void;
  onLoadSample: () => void;
  onNumQuestionsChange: (count: QuestionCount) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onGenerate: () => void;
}

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];

const DIFFICULTY_DESCRIPTIONS: Record<Difficulty, string> = {
  Easy: 'Checks direct recall of key definitions, terms, and explicit facts from your notes.',
  Medium: 'Tests comprehension, cause-and-effect relationships, and straightforward concept application.',
  Hard: 'Challenges synthesis across sections, subtle distinctions, and multi-step reasoning.',
};

export function NotesSetupView({
  notes,
  charCount,
  wordCount,
  maxChars,
  numQuestions,
  difficulty,
  isLoading,
  errorMessage,
  canRetry,
  trimNotice,
  onNotesChange,
  onFileUpload,
  onLoadSample,
  onNumQuestionsChange,
  onDifficultyChange,
  onGenerate,
}: NotesSetupViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
    event.target.value = '';
  };

  return (
    <div className="animate-fade-slide grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(310px,1fr)] lg:items-start">
      {/* Left Zone: Notes Input Card */}
      <section
        aria-labelledby="notes-heading"
        className="rounded-2xl bg-white p-5 sm:p-7 shadow-[0_12px_36px_-12px_rgba(79,70,229,0.12)]"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="notes-heading" className="text-lg font-semibold tracking-tight text-slate-900">
            Class notes
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-blue-500 hover:bg-blue-50/50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <span>Load sample notes</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-blue-500 hover:bg-blue-50/50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <span>Upload .txt file</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,text/plain"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload a .txt file of class notes"
            />
          </div>
        </div>

        {trimNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm text-blue-900"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <span>{trimNotice}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            {canRetry && (
              <button
                type="button"
                onClick={onGenerate}
                disabled={isLoading}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors duration-200 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div>
          <label htmlFor="notes-textarea" className="sr-only">
            Paste your class notes
          </label>
          <textarea
            id="notes-textarea"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            disabled={isLoading}
            rows={14}
            placeholder="Paste lecture notes, textbook summaries, historical timelines, or code snippets here..."
            className="w-full min-h-[240px] lg:min-h-[360px] resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>
              {charCount.toLocaleString()} characters · {wordCount.toLocaleString()} words
            </span>
            <span>Limit {maxChars.toLocaleString()} characters</span>
          </div>
        </div>
      </section>

      {/* Right Zone: Quiz Settings Card */}
      <aside
        aria-labelledby="quiz-settings-heading"
        className="rounded-2xl bg-white p-5 sm:p-7 shadow-[0_12px_36px_-12px_rgba(79,70,229,0.12)]"
      >
        <h2 id="quiz-settings-heading" className="mb-5 text-lg font-semibold tracking-tight text-slate-900">
          Quiz settings
        </h2>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="question-count-select"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Number of questions
            </label>
            <select
              id="question-count-select"
              value={numQuestions}
              onChange={(e) => onNumQuestionsChange(Number(e.target.value) as QuestionCount)}
              disabled={isLoading}
              className="h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 transition-all duration-200 hover:border-blue-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
              <option value={8}>8 questions</option>
              <option value={10}>10 questions</option>
              <option value={12}>12 questions</option>
              <option value={15}>15 questions</option>
            </select>
            {numQuestions >= 10 && (charCount < 600 || wordCount < 100) && (
              <p className="mt-2 text-xs leading-relaxed text-amber-700">
                Long notes work best for 10+ questions. Shorter notes may produce fewer questions.
              </p>
            )}
          </div>

          <div>
            <span id="difficulty-group-label" className="mb-2 block text-sm font-medium text-slate-700">
              Difficulty
            </span>
            <div
              role="radiogroup"
              aria-labelledby="difficulty-group-label"
              className="grid grid-cols-3 gap-1 rounded-xl bg-indigo-50/80 p-1"
            >
              {DIFFICULTIES.map((level) => {
                const isActive = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    disabled={isLoading}
                    onClick={() => onDifficultyChange(level)}
                    className={`min-h-[38px] rounded-lg px-2 text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      isActive
                        ? 'bg-white text-indigo-700 font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
              {DIFFICULTY_DESCRIPTIONS[difficulty]}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onGenerate}
              disabled={isLoading}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-purple-700 hover:to-blue-700 hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none whitespace-nowrap shrink-0"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isLoading ? `Writing ${numQuestions} questions...` : 'Generate Quiz'}</span>
            </button>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Questions are generated strictly from your notes with 4 choices and an explanation for each answer.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
