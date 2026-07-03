export type ThemeType = 'classic' | 'engineering' | 'modern' | 'apple' | 'notion' | 'material' | 'minimal' | 'glassmorphism' | 'magazine';

export interface Folder {
  id: string;
  name: string;
  createdAt: number;
}

export interface FormulaItem {
  id: string;
  formula: string; // LaTeX format
  name: string;
  explanation: string;
  derivation?: string;
  exampleProblem?: {
    question: string;
    steps: string[];
    answer: string;
  };
}

export interface DiagramItem {
  id: string;
  title: string;
  type: 'flowchart' | 'mindmap' | 'process' | 'concept';
  svgDefinition: string; // Standard SVG code or instructions to render simple shapes
  nodes: Array<{ id: string; label: string; x: number; y: number; color?: string }>;
  edges: Array<{ from: string; to: string; label?: string }>;
}

export interface CodeBlockItem {
  language: string;
  code: string;
  explanation: string;
  complexity: {
    time: string;
    space: string;
    analysis: string;
  };
  sandboxInputs?: string[];
  expectedOutput?: string;
}

export interface TableItem {
  headers: string[];
  rows: string[][];
  summary?: string;
  highlightRows?: number[];
}

export interface Section {
  id: string;
  title: string;
  content: string; // Markdown formatted content
  formulas: FormulaItem[];
  diagrams: DiagramItem[];
  codeBlock?: CodeBlockItem;
  table?: TableItem;
  enhancedExpls?: {
    [key: string]: { // concept or phrase
      easy: string;
      detailed: string;
      application: string;
      examTip: string;
      memoryTrick: string;
    };
  };
}

export interface Chapter {
  id: string;
  title: string;
  introduction: string;
  sections: Section[];
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface Book {
  title: string;
  theme: ThemeType;
  preface: string;
  chapters: Chapter[];
  glossary: GlossaryItem[];
  references: string[];
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true-false' | 'fill-blank' | 'numerical' | 'short-answer';
  question: string;
  options?: string[]; // for mcq
  correctAnswer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  score?: number;
  userAnswers?: { [questionId: string]: string };
  completedAt?: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  difficultyRating?: 'easy' | 'good' | 'hard' | 'again';
  nextReviewDate?: number;
}

export interface RevisionSheet {
  id: string;
  summary: string;
  formulaSheet: string[]; // Latex lists
  flashcards: Flashcard[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'tutor';
  text: string;
  timestamp: number;
}

export interface Project {
  id: string;
  name: string;
  folderId: string | null;
  createdAt: number;
  book: Book | null;
  quizzes: Quiz[];
  revision: RevisionSheet | null;
  chats: ChatMessage[];
  status: 'empty' | 'processing' | 'ready' | 'error';
  processingStep?: string;
  progress?: number;
}
