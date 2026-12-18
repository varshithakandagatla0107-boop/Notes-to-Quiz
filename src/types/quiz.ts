export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionCount = 3 | 5 | 8 | 10 | 12 | 15;

export interface QuizQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface GenerateQuizRequest {
  notes: string;
  numQuestions: QuestionCount;
  difficulty: Difficulty;
  previousQuestions?: string[];
}

export interface GenerateQuizResponse {
  questions: QuizQuestion[];
}
