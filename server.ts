import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type { Difficulty, QuestionCount, QuizQuestion } from './src/types/quiz.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const MAX_NOTES_LENGTH = 15000;
const MIN_NOTES_LENGTH = 100;
const MIN_NOTES_WORDS = 20;

const ALLOWED_COUNTS = new Set<QuestionCount>([3, 5, 8, 10, 12, 15]);
const ALLOWED_DIFFICULTIES = new Set<Difficulty>(['Easy', 'Medium', 'Hard']);

function buildQuizJsonSchema(numQuestions: number) {
  return {
    type: 'array',
    minItems: numQuestions,
    maxItems: numQuestions,
    description: `Exactly ${numQuestions} unique multiple-choice quiz questions grounded strictly in the provided notes.`,
    items: {
      type: 'object',
      properties: {
        question: {
          type: 'string',
          description:
            'Multiple-choice question based strictly on the supplied notes. Short inline code or fenced code blocks are allowed for programming notes.',
        },
        options: {
          type: 'array',
          minItems: 4,
          maxItems: 4,
          items: { type: 'string' },
          description: 'Exactly 4 distinct answer choices without letter or number prefixes.',
        },
        correctIndex: {
          type: 'integer',
          minimum: 0,
          maximum: 3,
          description: 'Zero-based index (0, 1, 2, or 3) of the single correct option.',
        },
        explanation: {
          type: 'string',
          description:
            '1-2 sentences stating why the correct answer is right according to the notes and, in one clause, why a tempting wrong answer is incorrect.',
        },
      },
      required: ['question', 'options', 'correctIndex', 'explanation'],
    },
  };
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeQuizPayload(raw: unknown, expectedCount: number): QuizQuestion[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }

  const normalized: QuizQuestion[] = [];
  const seenQuestions = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }

    const candidate = item as Record<string, unknown>;
    if (typeof candidate.question !== 'string' || !candidate.question.trim()) {
      continue;
    }

    if (!Array.isArray(candidate.options) || candidate.options.length !== 4) {
      continue;
    }

    const trimmedOptions = candidate.options.map((opt) =>
      typeof opt === 'string' ? opt.trim() : ''
    );
    if (trimmedOptions.some((opt) => opt.length === 0)) {
      continue;
    }

    const idx = candidate.correctIndex;
    if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx > 3) {
      continue;
    }

    if (typeof candidate.explanation !== 'string' || !candidate.explanation.trim()) {
      continue;
    }

    const cleanQuestion = candidate.question.trim();
    const dedupKey = cleanQuestion.toLowerCase();
    if (seenQuestions.has(dedupKey)) {
      continue;
    }
    seenQuestions.add(dedupKey);

    normalized.push({
      question: cleanQuestion,
      options: [
        trimmedOptions[0],
        trimmedOptions[1],
        trimmedOptions[2],
        trimmedOptions[3],
      ],
      correctIndex: idx as 0 | 1 | 2 | 3,
      explanation: candidate.explanation.trim(),
    });
  }

  if (normalized.length === 0) {
    return null;
  }

  return normalized.slice(0, expectedCount);
}

function stripMarkdownCodeFences(text: string): string {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function extractInteractionText(interaction: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }

  if (Array.isArray(interaction.steps)) {
    const chunks: string[] = [];
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string') {
            chunks.push(block.text);
          }
        }
      }
    }
    return chunks.join('');
  }

  return '';
}

async function generateQuizWithRetry(
  ai: GoogleGenAI,
  notes: string,
  numQuestions: QuestionCount,
  difficulty: Difficulty,
  previousQuestions: string[]
): Promise<QuizQuestion[]> {
  const difficultyGuidance: Record<Difficulty, string> = {
    Easy: 'Focus on direct recall of explicit facts, definitions, terms, dates, or stated outcomes in the notes.',
    Medium:
      'Test comprehension, cause-and-effect relationships, comparisons, or straightforward application of concepts or code in the notes.',
    Hard: 'Test synthesis across different parts of the notes, multi-step reasoning, subtle distinctions, edge cases, or tracing logic implied by the notes.',
  };

  const systemInstruction = `You are an expert educational quiz writer for students across all subjects (science, history, literature, economics, programming, etc.).

STRICT RULES:
1. Base EVERY question, option, and explanation ONLY on the supplied class notes. Never introduce outside facts, assumptions, or trivia not directly supported by the notes.
2. Create exactly ${numQuestions} unique, non-repeating multiple-choice questions. Every question must test a distinct concept, fact, or code behavior from the notes.
3. Difficulty: ${difficulty}. ${difficultyGuidance[difficulty]}
4. Each question must have exactly 4 plausible options with only ONE unambiguously correct answer. Never prefix options with "A.", "B.", "1.", etc.
5. Distribute correctIndex naturally across 0, 1, 2, and 3.
6. Explanation rule (MANDATORY): Write 1-2 sentences that explain WHY the correct answer is right based on the notes AND include one clause explaining WHY a tempting wrong option is incorrect (for example: "...whereas [other concept] happens in [different stage/does X instead].").
7. For programming or technical notes, short inline code using backticks (\`code\`) or concise fenced code blocks (\`\`\`lang ... \`\`\`) are allowed inside questions, options, and explanations.`;

  const priorQuestionsBlock =
    previousQuestions.length > 0
      ? `\n\nDo NOT repeat or rephrase any of these questions:\n${previousQuestions
          .map((q, idx) => `${idx + 1}. ${q}`)
          .join('\n')}\n\nCover different parts of the notes, and different facts than before.`
      : '';

  const prompt = `Generate exactly ${numQuestions} questions for a ${difficulty} multiple-choice quiz based ONLY on the following student notes:${priorQuestionsBlock}\n\n"""\n${notes}\n"""`;

  let lastError: unknown;
  const maxAttempts = 2;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          temperature: 1.0,
          thinking_level: 'minimal',
          max_output_tokens: 8192,
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: buildQuizJsonSchema(numQuestions),
        },
      });

      const rawText = extractInteractionText(
        interaction as unknown as {
          output_text?: string;
          steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
        }
      );

      console.log('Raw Gemini response:', rawText);

      if (!rawText.trim()) {
        throw new Error('Model returned empty output_text.');
      }

      const cleanedText = stripMarkdownCodeFences(rawText);

      let parsed: unknown;
      try {
        parsed = JSON.parse(cleanedText);
      } catch (parseError) {
        console.error('JSON.parse failed on Gemini response:', parseError);
        throw new Error('Invalid JSON returned by Gemini.');
      }

      const questions = normalizeQuizPayload(parsed, numQuestions);
      if (!questions) {
        throw new Error('Model JSON failed quiz schema validation.');
      }

      return questions;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error('Quiz generation failed.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/generate-quiz', async (req, res) => {
    try {
      const rawNotes = typeof req.body?.notes === 'string' ? req.body.notes : '';
      const requestedCount = Number(req.body?.numQuestions) as QuestionCount;
      const requestedDifficulty = req.body?.difficulty as Difficulty;
      const rawPrevious = Array.isArray(req.body?.previousQuestions)
        ? req.body.previousQuestions
        : [];
      const previousQuestions = rawPrevious
        .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item: string) => item.trim())
        .slice(-100);

      const numQuestions: QuestionCount = ALLOWED_COUNTS.has(requestedCount) ? requestedCount : 5;
      const difficulty: Difficulty = ALLOWED_DIFFICULTIES.has(requestedDifficulty)
        ? requestedDifficulty
        : 'Medium';

      const trimmedNotes = rawNotes.trim();
      if (!trimmedNotes) {
        return res.status(400).json({ error: 'Please paste some notes first.' });
      }

      const boundedNotes =
        trimmedNotes.length > MAX_NOTES_LENGTH
          ? trimmedNotes.slice(0, MAX_NOTES_LENGTH)
          : trimmedNotes;

      if (boundedNotes.length < MIN_NOTES_LENGTH || countWords(boundedNotes) < MIN_NOTES_WORDS) {
        return res.status(400).json({
          error: 'These notes are too short to make a good quiz. Please add a few more sentences.',
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error('GEMINI_API_KEY environment variable is missing.');
        return res.status(500).json({ error: 'Something went wrong. Please try again' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const questions = await generateQuizWithRetry(
        ai,
        boundedNotes,
        numQuestions,
        difficulty,
        previousQuestions
      );
      return res.json({ questions });
    } catch (error) {
      console.error('Error generating quiz:', error);
      return res.status(502).json({ error: 'Something went wrong. Please try again' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Notes to Quiz server listening on http://localhost:${PORT}`);
  });
}

startServer();
