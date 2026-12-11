import { z } from 'zod';

import {
  ANSWER_COUNT,
  languageCodeSchema,
  MAX_LANGUAGES,
  questionMediaSchema,
  screenLayoutSchema,
} from '@/types/editor';
import { plotTwistSettingsSchema } from '@/types/plot-twists';
import { quizBackgroundSchema } from '@/types/quiz-backgrounds';

/**
 * A quiz as a file, for exporting and importing (`/api/quizzes/[quizId]/export`, `/api/quizzes/import`). Music and
 * uploaded pictures stay with the account, so only picture links come along. Older files from `scripts/import-quiz.ts`
 * (no `format`, `version`, theme or twists) still import.
 */
export const QUIZ_FILE_VERSION = 1;
export const MAX_FILE_QUESTIONS = 500;

const fileTranslationSchema = z.object({
  text: z.string().max(1000),
  /** Up to four; older files may have fewer, the editor fills the rest in empty. */
  answers: z.array(z.string().max(300)).min(1).max(ANSWER_COUNT),
});

const fileQuestionSchema = z.object({
  type: z.enum(['abcd', 'video']).default('abcd'),
  durationSeconds: z.number().int().min(5).max(600).default(20),
  correctAnswerIndex: z
    .number()
    .int()
    .min(0)
    .max(ANSWER_COUNT - 1),
  /** Keyed by language code; languages the quiz doesn't have are ignored. */
  translations: z.record(z.string(), fileTranslationSchema),
  /** Clips of a video question. */
  media: questionMediaSchema.nullish(),
  /** Picture of an ABCD question, only as a link. */
  image: z.object({ url: z.url({ protocol: /^https?$/ }).max(2000) }).nullish(),
});

export const quizFileSchema = z.object({
  format: z.literal('quiz').optional(),
  version: z.literal(QUIZ_FILE_VERSION).optional(),
  title: z.string().trim().min(1).max(200),
  languages: z.array(languageCodeSchema).min(1).max(MAX_LANGUAGES),
  screenLayout: screenLayoutSchema.optional(),
  background: quizBackgroundSchema.optional(),
  plotTwists: plotTwistSettingsSchema.optional(),
  questions: z.array(fileQuestionSchema).max(MAX_FILE_QUESTIONS),
});

export type QuizFile = z.infer<typeof quizFileSchema>;

export const importResultSchema = z.object({ id: z.uuid() });
