import { z } from 'zod';

import { plotTwistKeySchema, plotTwistSettingSchema, plotTwistSettingsSchema } from '@/types/plot-twists';
import { quizBackgroundSchema } from '@/types/quiz-backgrounds';

/**
 * Contract of the dashboard's quiz editor (`/api/quizzes`, `/api/questions`). Unlike the game API (`types/quiz.ts`)
 * it works with real uuids and the stored media sources, because only the owner ever sees it.
 */

export const ANSWER_COUNT = 4;
export const MAX_LANGUAGES = 6;

/** BCP 47-ish language code: `en`, `zh`, `pt-BR`. */
export const languageCodeSchema = z
  .string()
  .trim()
  .regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/, 'Use a language code such as en, nl or pt-BR.');

const seconds = z.number().int().min(0).max(86_400);

export const mediaSourceSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('url'), url: z.url({ protocol: /^https?$/ }).max(2000) }),
  z.object({
    provider: z.literal('youtube'),
    videoId: z.string().regex(/^[\w-]{11}$/, 'Not a YouTube video id.'),
    startSeconds: seconds.optional(),
    endSeconds: seconds.optional(),
  }),
  z.object({
    provider: z.literal('jellyfin'),
    itemId: z
      .string()
      .regex(
        /^[0-9a-f]{32}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        'Not a Jellyfin item id.',
      ),
  }),
]);

export type MediaSourceInput = z.infer<typeof mediaSourceSchema>;

export const questionMediaSchema = z.object({
  start: mediaSourceSchema.optional(),
  end: mediaSourceSchema.optional(),
  startThumbnailUrl: z
    .url({ protocol: /^https?$/ })
    .max(2000)
    .optional(),
  endThumbnailUrl: z
    .url({ protocol: /^https?$/ })
    .max(2000)
    .optional(),
});

/** Largest picture upload; the editor shrinks pictures to `MAX_IMAGE_SIDE` first, so real files stay far below it. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1920;

export const questionImageSchema = z.discriminatedUnion('provider', [
  z.object({
    provider: z.literal('upload'),
    url: z.url({ protocol: /^https$/ }).max(2000),
    pathname: z.string().min(1).max(500),
  }),
  z.object({ provider: z.literal('url'), url: z.url({ protocol: /^https?$/ }).max(2000) }),
]);

export type QuestionImageInput = z.infer<typeof questionImageSchema>;

export const editorTranslationSchema = z.object({
  text: z.string().max(1000),
  answers: z.array(z.string().max(300)).length(ANSWER_COUNT),
});

export type EditorTranslation = z.infer<typeof editorTranslationSchema>;

export const editorQuestionSchema = z.object({
  id: z.uuid(),
  type: z.enum(['abcd', 'video']),
  durationSeconds: z.number().int().min(5).max(600),
  correctAnswerIndex: z
    .number()
    .int()
    .min(0)
    .max(ANSWER_COUNT - 1),
  media: questionMediaSchema.nullable(),
  /** Only ABCD questions have one. */
  image: questionImageSchema.nullable(),
  /** Keyed by language code; a language the quiz has but the question lacks is simply missing. */
  translations: z.record(z.string(), editorTranslationSchema),
});

export type EditorQuestion = z.infer<typeof editorQuestionSchema>;

export const screenLayouts = ['stage', 'split'] as const;

export const screenLayoutSchema = z.enum(screenLayouts);

export type ScreenLayout = z.infer<typeof screenLayoutSchema>;

export const editorQuizSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  languages: z.array(z.string()),
  screenLayout: screenLayoutSchema,
  background: quizBackgroundSchema,
  /** Every plot twist with its setting, defaults filled in. */
  plotTwists: z.record(plotTwistKeySchema, plotTwistSettingSchema),
  /** A game is in progress: adding, removing and reordering questions waits until it ends. */
  hasRunningGame: z.boolean(),
  /** Blob folder for the owner's picture uploads; `null` when uploads are off and the editor only takes a link. */
  imageFolder: z.string().nullable(),
  questions: z.array(editorQuestionSchema),
});

export type EditorQuiz = z.infer<typeof editorQuizSchema>;

export const createQuizPayloadSchema = z.object({
  title: z.string().trim().min(1).max(200),
  languages: z.array(languageCodeSchema).min(1).max(MAX_LANGUAGES),
});

export const updateQuizPayloadSchema = createQuizPayloadSchema.partial().extend({
  screenLayout: screenLayoutSchema.optional(),
  background: quizBackgroundSchema.optional(),
  /** Only the twists that change; the others keep their setting. */
  plotTwists: plotTwistSettingsSchema.optional(),
});

/** Autosave of one question: the editor always sends the whole question. */
export const updateQuestionPayloadSchema = editorQuestionSchema.omit({ id: true });

export type UpdateQuestionPayload = z.infer<typeof updateQuestionPayloadSchema>;

export const reorderPayloadSchema = z.object({ questionIds: z.array(z.uuid()).min(1) });

export const createdSchema = z.object({ id: z.uuid() });

export const jellyfinItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  /** Series and season for an episode, the year for a film, artist and album for a song. */
  detail: z.string().nullable(),
  /** Songs only. */
  artist: z.string().nullable(),
  durationSeconds: z.number().nullable(),
  hasImage: z.boolean(),
});

export type JellyfinItem = z.infer<typeof jellyfinItemSchema>;

export const jellyfinItemsSchema = z.object({ items: z.array(jellyfinItemSchema) });

/**
 * What still blocks a question from being played: empty texts or answers per language, missing clips. The editor
 * shows these, and starting a game is refused while any question has one.
 */
export type QuestionIssue = { kind: 'text' | 'answers'; language: string } | { kind: 'start-clip' | 'end-clip' };

export const questionIssues = (question: Omit<EditorQuestion, 'id'>, languages: string[]): QuestionIssue[] => {
  const issues: QuestionIssue[] = [];

  for (const language of languages) {
    const translation = question.translations[language];

    if (!translation?.text.trim()) issues.push({ kind: 'text', language });
    if (!translation || translation.answers.some((answer) => !answer.trim()))
      issues.push({ kind: 'answers', language });
  }

  if (question.type === 'video' && !question.media?.start) issues.push({ kind: 'start-clip' });
  if (question.type === 'video' && !question.media?.end) issues.push({ kind: 'end-clip' });

  return issues;
};
