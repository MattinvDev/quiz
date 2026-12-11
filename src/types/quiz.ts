import { z } from 'zod';

import { QuestionEnum } from '@/enums/quiz-question';
import { activePlotTwistSchema, plotTwistKeySchema } from '@/types/plot-twists';
import { quizBackgroundSchema } from '@/types/quiz-backgrounds';

/**
 * API contract between the route handlers in `src/app/api` and the quiz screens. The server builds these shapes and the
 * client parses responses with the same schemas, so both sides always agree.
 *
 * Naming follows the screens ported from the wedding quiz: a game is a "server session", a team a "client session",
 * and a question's `id` is its 1-based number within the quiz (its uuid is only used server-side).
 */

export const revealPositionsSchema = z.object({
  first: z.boolean().optional(),
  second: z.boolean().optional(),
  third: z.boolean().optional(),
  /** Index of the current plot twist in `plotTwists`; set once the twists start. */
  twist: z.number().int().min(0).optional(),
  /** The current twist's result is shown. */
  twistRevealed: z.boolean().optional(),
  /** Twists the host skipped: they change no scores. */
  skippedTwists: z.array(plotTwistKeySchema).optional(),
  /** Every plot twist has been played (or there were none): the podium shows the final scores. */
  twistsDone: z.boolean().optional(),
});

export type RevealPositions = z.infer<typeof revealPositionsSchema>;

export const serverSessionSchema = z.object({
  /** Game uuid. */
  id: z.string(),
  quizTitle: z.string(),
  /** Layout of the big screen, chosen in the quiz settings. */
  screenLayout: z.enum(['stage', 'split']),
  /** Background colour of the game screens, chosen in the quiz settings. */
  background: quizBackgroundSchema,
  joinCode: z.string(),
  /** Languages of the quiz content; the first one is the default. */
  languages: z.array(z.string()),
  /** Number of the current question, `null` before the first one. */
  currentQuestion: z.number().int().nullable(),
  /** `false` once the host ended the game. */
  active: z.boolean(),
  currentQuestionEndTime: z.string().nullable(),
  videoPlaying: z.boolean(),
  videoFinished: z.boolean(),
  showTeams: z.boolean(),
  showAnswers: z.boolean(),
  showRankings: z.boolean(),
  revealPositions: revealPositionsSchema,
  /** The plot twists that end this game, in reveal order. */
  plotTwists: z.array(activePlotTwistSchema),
  /** Teams are placing their final wager, before the last question. */
  bettingOpen: z.boolean(),
  /** Correct answer of the current question, only sent once answers are shown (players can't peek before that). */
  currentCorrectAnswerIndex: z.number().int().nullable(),
});

export type ServerSession = z.infer<typeof serverSessionSchema>;

/**
 * What the host may change in one PATCH. Unknown keys are dropped, so screens can send a spread of the whole session.
 * Timer end times are always set by the server clock: send `startTimer` or `endTimerNow`, or `currentQuestionEndTime:
 * null` to clear it.
 */
export const updateSessionPayloadSchema = z.object({
  id: z.string(),
  currentQuestion: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional(),
  currentQuestionEndTime: z.null().optional().catch(undefined),
  startTimer: z.literal(true).optional(),
  endTimerNow: z.literal(true).optional(),
  videoPlaying: z.boolean().optional(),
  videoFinished: z.boolean().optional(),
  showTeams: z.boolean().optional(),
  showAnswers: z.boolean().optional(),
  showRankings: z.boolean().optional(),
  revealPositions: revealPositionsSchema.optional(),
  bettingOpen: z.boolean().optional(),
});

export type UpdateSessionPayload = z.input<typeof updateSessionPayloadSchema>;

export const questionTranslationSchema = z.object({
  text: z.string(),
  answers: z.array(z.string()),
});

/**
 * A clip as the big screen plays it. Jellyfin clips arrive as a `url` to our own streaming proxy, so the screen never
 * sees the Jellyfin server or its key.
 */
export const mediaClipSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('url'), url: z.string() }),
  z.object({
    provider: z.literal('youtube'),
    videoId: z.string(),
    startSeconds: z.number().int().min(0).optional(),
    endSeconds: z.number().int().positive().optional(),
  }),
]);

export type MediaClip = z.infer<typeof mediaClipSchema>;

export const questionSchema = z.object({
  /** 1-based number of the question within the quiz. */
  id: z.number().int(),
  type: z.enum(QuestionEnum),
  duration: z.number().int(),
  /** `-1` for players: they get the correct answer through the session once it is revealed. */
  correctAnswerIndex: z.number().int(),
  /** Text and answers in the quiz's default language. */
  text: z.string(),
  answers: z.array(z.string()),
  /** Per language code, including the default language. */
  translations: z.record(z.string(), questionTranslationSchema),
  videoStart: mediaClipSchema.nullable(),
  videoEnd: mediaClipSchema.nullable(),
  videoStartThumbnail: z.string().nullable(),
  videoEndThumbnail: z.string().nullable(),
  /** Picture of an ABCD question for the big screen (our media route for uploads); `null` without one. */
  image: z.string().nullable(),
});

export const questionListSchema = z.array(questionSchema);

export type Question = z.infer<typeof questionSchema>;

export const clientSessionSchema = z.object({
  /** Team uuid. */
  id: z.string(),
  /** Game uuid. */
  sessionId: z.string(),
  name: z.string(),
  language: z.string().nullable(),
  /** Correct answers. */
  score: z.number().int(),
  /** Correct answers before the current question: the score the ranking moved from. */
  previousScore: z.number().int(),
  totalSecondsUsed: z.number().int(),
});

export const clientSessionListSchema = z.array(clientSessionSchema);

export type ClientSession = z.infer<typeof clientSessionSchema>;

export const joinGamePayloadSchema = z.object({
  joinCode: z.string().trim().toUpperCase().min(1).max(8),
  name: z.string().trim().min(1).max(100),
  language: z.string().max(10).optional(),
});

export type JoinGamePayload = z.input<typeof joinGamePayloadSchema>;

/** Only returned when joining: the token is kept in localStorage and sent as `X-Quiz-Token` on every write. */
export const createdClientSessionSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  token: z.string().regex(/^[0-9a-f]{64}$/),
});

export const answerSchema = z.object({
  id: z.string(),
  /** Team uuid. */
  clientId: z.string(),
  serverSessionId: z.string(),
  /** Question number. */
  questionId: z.number().int(),
  /** `null` when the team did not answer in time. */
  answerIndex: z.number().int().nullable(),
});

export const answerListSchema = z.array(answerSchema);

export type Answer = z.infer<typeof answerSchema>;

export const answerPostSchema = z.object({
  clientId: z.string().uuid(),
  questionId: z.number().int().positive(),
  answerIndex: z.number().int().min(0),
});

export type AnswerPost = z.infer<typeof answerPostSchema>;
export type AnswersGet = { serverSessionId: string; questionId: number };

export const okResponseSchema = z.object({ ok: z.literal(true) });
