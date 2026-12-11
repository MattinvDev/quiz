import type { CSSProperties } from 'react';
import { z } from 'zod';

/**
 * A theme of the game screens. The page is `base` lit by a `glow` in the moving blobs; `accent` is the pop colour of
 * the picked answer, the main button and the timer (with `onAccent` on top of it); `text` is the colour of all other
 * text. A `light` theme has a pale base with dark text, and white cards instead of see-through ones.
 */
export type QuizColours = {
  base: string;
  glow: string;
  accent: string;
  onAccent: string;
  text: string;
  light?: true;
};

/**
 * The themes a quiz can pick, by the key stored on the quiz. The dark ones are deep and warm, lit by one glow (like a
 * cosy pub); the light ones are pastels with a strong accent.
 */
export const QUIZ_BACKGROUNDS = {
  night: { base: '#171a33', glow: '#4f56b8', accent: '#c9ccff', onAccent: '#171a33', text: '#eef0ff' },
  ember: { base: '#2e1d12', glow: '#c98a3d', accent: '#f4d9a6', onAccent: '#2e1d12', text: '#fff4e0' },
  ocean: { base: '#0e2131', glow: '#2f7fa6', accent: '#9fd8ef', onAccent: '#0e2131', text: '#eaf6fd' },
  lagoon: { base: '#0b2627', glow: '#2a8a7e', accent: '#9ee3d4', onAccent: '#0b2627', text: '#e8faf6' },
  forest: { base: '#16241a', glow: '#5f8a3e', accent: '#cde59a', onAccent: '#16241a', text: '#f1f7e4' },
  berry: { base: '#2a1120', glow: '#a8436a', accent: '#f5b6cb', onAccent: '#2a1120', text: '#fff0f5' },
  plum: { base: '#221333', glow: '#7d52ad', accent: '#d9c3f4', onAccent: '#221333', text: '#f7f0ff' },
  slate: { base: '#1c1f24', glow: '#6f7b88', accent: '#d7dde4', onAccent: '#1c1f24', text: '#f2f4f7' },
  peach: { base: '#fff1e8', glow: '#ffbfa3', accent: '#d9532f', onAccent: '#ffffff', text: '#3b1d2a', light: true },
  lemon: { base: '#fffbe6', glow: '#ffe07a', accent: '#2b2a12', onAccent: '#ffd166', text: '#2b2a12', light: true },
  mint: { base: '#eefaf4', glow: '#9fe3c6', accent: '#1f7a5a', onAccent: '#ffffff', text: '#12372c', light: true },
  sky: { base: '#eef5ff', glow: '#a9cdff', accent: '#2453b8', onAccent: '#ffffff', text: '#10264d', light: true },
  lilac: { base: '#f6f0ff', glow: '#d3bfff', accent: '#6b3fc0', onAccent: '#ffffff', text: '#241540', light: true },
} as const satisfies Record<string, QuizColours>;

export type QuizBackground = keyof typeof QUIZ_BACKGROUNDS;

export const quizBackgrounds = Object.keys(QUIZ_BACKGROUNDS) as QuizBackground[];

export const quizBackgroundSchema = z.enum(quizBackgrounds as [QuizBackground, ...QuizBackground[]]);

export const DEFAULT_QUIZ_BACKGROUND: QuizBackground = 'night';

/** The CSS variables `.quiz` (see `quiz-page.scss`) and the editor's previews read a theme from. */
export const quizThemeStyle = (key: QuizBackground): CSSProperties => {
  const theme: QuizColours = QUIZ_BACKGROUNDS[key];
  return {
    '--quiz-theme-color': theme.base,
    '--quiz-glow': theme.glow,
    '--quiz-accent': theme.accent,
    '--quiz-on-accent': theme.onAccent,
    '--quiz-fg': theme.text,
  } as CSSProperties;
};

export const isLightQuizBackground = (key: QuizBackground) => 'light' in QUIZ_BACKGROUNDS[key];
