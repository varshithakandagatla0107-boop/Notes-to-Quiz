/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { NotesSetupView } from './components/NotesSetupView.tsx';
import { QuizResultsView } from './components/QuizResultsView.tsx';
import { QuizRunnerView } from './components/QuizRunnerView.tsx';
import { SAMPLE_PHOTOSYNTHESIS_NOTES } from './data/sampleNotes.ts';
import type { Difficulty, QuestionCount, QuizQuestion } from './types/quiz.ts';

const MAX_NOTES_CHARS = 15000;
const MIN_NOTES_CHARS = 100;
const MIN_NOTES_WORDS = 20;

type ViewMode = 'setup' | 'quiz' | 'results';

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function stripMarkdownCodeFences(text: string): string {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function validateClientQuestions(raw: unknown): raw is QuizQuestion[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return false;
  }

  for (const item of raw) {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.question !== 'string' || !candidate.question.trim()) return false;
    if (!Array.isArray(candidate.options) || candidate.options.length !== 4) return false;
    if (candidate.options.some((opt) => typeof opt !== 'string' || !opt.trim())) return false;
    if (
      typeof candidate.correctIndex !== 'number' ||
      !Number.isInteger(candidate.correctIndex) ||
      candidate.correctIndex < 0 ||
      candidate.correctIndex > 3
    ) {
      return false;
    }
    if (typeof candidate.explanation !== 'string' || !candidate.explanation.trim()) return false;
  }

  return true;
}

export default function App() {
  const [view, setView] = useState<ViewMode>('setup');
  const [notes, setNotes] = useState('');
  const [numQuestions, setNumQuestions] = useState<QuestionCount>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [trimNotice, setTrimNotice] = useState<string | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [requestedQuestionCount, setRequestedQuestionCount] = useState<QuestionCount>(5);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([]);
  const [score, setScore] = useState(0);

  const handleNotesChange = (rawValue: string) => {
    setErrorMessage(null);
    setCanRetry(false);
    if (rawValue !== notes) {
      setAskedQuestions([]);
    }

    if (rawValue.length > MAX_NOTES_CHARS) {
      setNotes(rawValue.slice(0, MAX_NOTES_CHARS));
      setTrimNotice(
        `Your notes exceeded ${MAX_NOTES_CHARS.toLocaleString()} characters and were trimmed to the ${MAX_NOTES_CHARS.toLocaleString()}-character limit.`
      );
      return;
    }

    setNotes(rawValue);
    if (trimNotice) {
      setTrimNotice(null);
    }
  };

  const handleFileUpload = async (file: File) => {
    setErrorMessage(null);
    setCanRetry(false);
    setTrimNotice(null);
    setAskedQuestions([]);

    try {
      const content = await file.text();
      if (!content.trim()) {
        setNotes('');
        setErrorMessage('Please paste some notes first.');
        return;
      }

      if (content.length > MAX_NOTES_CHARS) {
        setNotes(content.slice(0, MAX_NOTES_CHARS));
        setTrimNotice(
          `The uploaded file exceeded ${MAX_NOTES_CHARS.toLocaleString()} characters and was trimmed to the ${MAX_NOTES_CHARS.toLocaleString()}-character limit.`
        );
      } else {
        setNotes(content);
      }
    } catch {
      setErrorMessage('Could not read that file. Please try another .txt file.');
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setCanRetry(false);
    setTrimNotice(null);
    setAskedQuestions([]);
    setNotes(SAMPLE_PHOTOSYNTHESIS_NOTES);
  };

  const startQuizSession = (quizQuestions: QuizQuestion[], requestedCount: QuestionCount) => {
    setErrorMessage(null);
    setCanRetry(false);
    setQuestions(quizQuestions);
    setRequestedQuestionCount(requestedCount);
    setCurrentIndex(0);
    setUserAnswers(new Array(quizQuestions.length).fill(null));
    setScore(0);
    setView('quiz');
  };

  const handleGenerate = async () => {
    if (isLoading) return;

    setErrorMessage(null);
    setCanRetry(false);

    let workingNotes = notes;
    if (workingNotes.length > MAX_NOTES_CHARS) {
      workingNotes = workingNotes.slice(0, MAX_NOTES_CHARS);
      setNotes(workingNotes);
      setTrimNotice(
        `Your notes exceeded ${MAX_NOTES_CHARS.toLocaleString()} characters and were trimmed to the ${MAX_NOTES_CHARS.toLocaleString()}-character limit.`
      );
    }

    const trimmed = workingNotes.trim();
    if (!trimmed) {
      setErrorMessage('Please paste some notes first.');
      return;
    }

    if (trimmed.length < MIN_NOTES_CHARS || countWords(trimmed) < MIN_NOTES_WORDS) {
      setErrorMessage(
        'These notes are too short to make a good quiz. Please add a few more sentences.'
      );
      return;
    }

    const targetCount = numQuestions;
    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: trimmed,
          numQuestions: targetCount,
          difficulty,
          previousQuestions: askedQuestions,
        }),
        signal: controller.signal,
      });

      const rawResponseText = await response.text();
      console.log('Raw quiz API response:', rawResponseText);

      let payload: { questions?: unknown; error?: string } | null = null;
      try {
        payload = JSON.parse(stripMarkdownCodeFences(rawResponseText)) as {
          questions?: unknown;
          error?: string;
        };
      } catch (parseErr) {
        console.error('Failed to parse quiz response JSON:', parseErr);
        payload = null;
      }

      if (!response.ok) {
        if (response.status === 400 && payload?.error) {
          setErrorMessage(payload.error);
          setCanRetry(false);
        } else {
          setErrorMessage('Something went wrong. Please try again');
          setCanRetry(true);
        }
        return;
      }

      const candidateQuestions = Array.isArray(payload) ? payload : payload?.questions;
      if (!validateClientQuestions(candidateQuestions)) {
        setErrorMessage('Something went wrong. Please try again');
        setCanRetry(true);
        return;
      }

      setAskedQuestions((prev) => {
        const seen = new Set(prev.map((q) => q.toLowerCase()));
        const additions = candidateQuestions
          .map((q) => q.question.trim())
          .filter((q) => q && !seen.has(q.toLowerCase()));
        return [...prev, ...additions];
      });

      startQuizSession(candidateQuestions, targetCount);
    } catch (err) {
      console.error('Quiz generation request error:', err);
      setErrorMessage('Something went wrong. Please try again');
      setCanRetry(true);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    if (userAnswers[currentIndex] !== null) return;

    const currentQuestion = questions[currentIndex];
    const nextAnswers = [...userAnswers];
    nextAnswers[currentIndex] = optionIndex;
    setUserAnswers(nextAnswers);

    if (optionIndex === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setView('results');
    }
  };

  const handleRetrySameQuiz = () => {
    startQuizSession(questions, requestedQuestionCount);
  };

  const handleNewNotes = () => {
    setErrorMessage(null);
    setCanRetry(false);
    setView('setup');
  };

  const charCount = notes.length;
  const wordCount = countWords(notes);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 text-slate-900">
      <header className="border-b border-indigo-100/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={handleNewNotes}
            className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-700 via-purple-700 to-blue-700 bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Notes to Quiz
          </button>

          {view !== 'setup' && (
            <button
              type="button"
              onClick={handleNewNotes}
              disabled={isLoading}
              className="text-sm font-medium text-slate-600 transition-colors duration-200 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              New notes
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        {view === 'quiz' && questions[currentIndex] ? (
          <QuizRunnerView
            questions={questions}
            requestedCount={requestedQuestionCount}
            currentIndex={currentIndex}
            selectedOption={userAnswers[currentIndex]}
            score={score}
            difficulty={difficulty}
            onSelectOption={handleSelectOption}
            onNext={handleNextQuestion}
          />
        ) : view === 'results' && questions.length > 0 ? (
          <QuizResultsView
            questions={questions}
            requestedCount={requestedQuestionCount}
            numQuestions={numQuestions}
            userAnswers={userAnswers}
            score={score}
            difficulty={difficulty}
            isLoading={isLoading}
            errorMessage={errorMessage}
            canRetry={canRetry}
            onNewQuestions={handleGenerate}
            onRetrySameQuiz={handleRetrySameQuiz}
            onNewNotes={handleNewNotes}
          />
        ) : (
          <NotesSetupView
            notes={notes}
            charCount={charCount}
            wordCount={wordCount}
            maxChars={MAX_NOTES_CHARS}
            numQuestions={numQuestions}
            difficulty={difficulty}
            isLoading={isLoading}
            errorMessage={errorMessage}
            canRetry={canRetry}
            trimNotice={trimNotice}
            onNotesChange={handleNotesChange}
            onFileUpload={handleFileUpload}
            onLoadSample={handleLoadSample}
            onNumQuestionsChange={setNumQuestions}
            onDifficultyChange={setDifficulty}
            onGenerate={handleGenerate}
          />
        )}
      </main>
    </div>
  );
}
