import { z } from 'zod';

/**
 * Background colours a quiz can pick. All dark enough for the white text and glass cards of the game screens; the
 * screens derive their blobs and glass from this one colour (`--quiz-theme-color`).
 */
export const QUIZ_BACKGROUNDS = {
  night: '#252a55',
  ocean: '#134a63',
  lagoon: '#0f5257',
  forest: '#1f4d3a',
  ember: '#7a3a1a',
  berry: '#6b1f3d',
  plum: '#4a1f55',
  slate: '#2f3640',
} as const;

export const quizBackgrounds = Object.keys(QUIZ_BACKGROUNDS) as (keyof typeof QUIZ_BACKGROUNDS)[];

export const quizBackgroundSchema = z.enum(quizBackgrounds as [QuizBackground, ...QuizBackground[]]);

export type QuizBackground = keyof typeof QUIZ_BACKGROUNDS;

export const DEFAULT_QUIZ_BACKGROUND: QuizBackground = 'night';
