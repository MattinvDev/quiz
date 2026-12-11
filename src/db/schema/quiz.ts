import { relations, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import type { PlotTwistKey, PlotTwistSettings } from '@/types/plot-twists';
import type { QuizBackground } from '@/types/quiz-backgrounds';

import { user } from './auth';

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp({ withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

/** Visual settings of a quiz; every field is optional so the app falls back to its default theme. */
export type QuizTheme = {
  primaryColor?: string;
  backgroundImageUrl?: string;
  /** How the big screen lays out a question: answers under the question (`stage`) or beside it (`split`). */
  screenLayout?: 'stage' | 'split';
  /** Background colour of the game screens, a key of `QUIZ_BACKGROUNDS`. */
  background?: QuizBackground;
};

/** A quiz as its owner builds it in the dashboard. Playing it creates a `games` row. */
export const quizzes = pgTable(
  'quizzes',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: varchar({ length: 200 }).notNull(),
    /** BCP 47 codes (`en`, `zh`); the first one is the default language. */
    languages: text()
      .array()
      .notNull()
      .default(sql`ARRAY['en']::text[]`),
    theme: jsonb().$type<QuizTheme>().notNull().default({}),
    /** Which plot twists end the quiz and what they are worth; missing twists use their defaults. */
    plotTwists: jsonb().$type<PlotTwistSettings>().notNull().default({}),
    ...timestamps,
  },
  (table) => [index().on(table.ownerId)],
);

export const questionType = pgEnum('question_type', ['abcd', 'video']);

/**
 * Where a clip comes from. Jellyfin clips are streamed through `/api/media/jellyfin/...` with the owner's stored key
 * (never sent to a browser); YouTube clips play in YouTube's embedded player; `url` is any MP4/WebM file or HLS playlist.
 */
export type MediaSource =
  | { provider: 'url'; url: string }
  | { provider: 'youtube'; videoId: string; startSeconds?: number; endSeconds?: number }
  | { provider: 'jellyfin'; itemId: string };

/**
 * Clips of a `video` question: the start clip plays before the question, the end clip reveals the answer. Both are
 * optional while the question is being edited; a game only starts when every video question has both.
 */
export type QuestionMedia = {
  start?: MediaSource;
  end?: MediaSource;
  /** Optional; Jellyfin and YouTube clips fall back to their own thumbnail. */
  startThumbnailUrl?: string;
  endThumbnailUrl?: string;
};

/**
 * The picture of an ABCD question, shown beside the answers on the big screen. Uploads live in the private Blob store
 * and are served by `/api/media/questions/[questionId]/image`; a `url` picture loads straight from its link.
 */
export type QuestionImage = { provider: 'upload'; url: string; pathname: string } | { provider: 'url'; url: string };

export const questions = pgTable(
  'questions',
  {
    id: uuid().primaryKey().defaultRandom(),
    quizId: uuid()
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    /** Order within the quiz, starting at 0. */
    position: integer().notNull(),
    type: questionType().notNull().default('abcd'),
    durationSeconds: integer().notNull().default(20),
    correctAnswerIndex: integer().notNull(),
    media: jsonb().$type<QuestionMedia>(),
    image: jsonb().$type<QuestionImage>(),
    ...timestamps,
  },
  (table) => [
    index().on(table.quizId, table.position),
    check('questions_duration_positive', sql`${table.durationSeconds} > 0`),
    check('questions_correct_answer_non_negative', sql`${table.correctAnswerIndex} >= 0`),
  ],
);

/** Text of a question per language; `answers` has the same order in every language. */
export const questionTranslations = pgTable(
  'question_translations',
  {
    questionId: uuid()
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    language: text().notNull(),
    text: varchar({ length: 1000 }).notNull(),
    answers: text().array().notNull(),
  },
  (table) => [primaryKey({ columns: [table.questionId, table.language] })],
);

export const gameStatus = pgEnum('game_status', ['lobby', 'running', 'finished']);

/** How far the end of the game is: the plot twists the host has played and the podium places revealed. */
export type RevealPositions = {
  first?: boolean;
  second?: boolean;
  third?: boolean;
  /** Index of the current plot twist in the game's active twists; set once the twists start. */
  twist?: number;
  /** The current twist's result is shown. */
  twistRevealed?: boolean;
  /** Twists the host skipped: they change no scores. */
  skippedTwists?: PlotTwistKey[];
  /** Every plot twist has been played (or there were none): the podium shows the final scores. */
  twistsDone?: boolean;
};

/** One play-through of a quiz, driven by the host. Holds the live state that the screens poll or subscribe to. */
export const games = pgTable(
  'games',
  {
    id: uuid().primaryKey().defaultRandom(),
    quizId: uuid()
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    /** Short code players type or scan to join; unique among all games. */
    joinCode: varchar({ length: 8 }).notNull().unique(),
    status: gameStatus().notNull().default('lobby'),
    /** Position of the current question, `null` before the first one. */
    currentQuestionPosition: integer(),
    currentQuestionEndsAt: timestamp({ withTimezone: true }),
    videoPlaying: boolean().notNull().default(false),
    videoFinished: boolean().notNull().default(false),
    showTeams: boolean().notNull().default(false),
    showAnswers: boolean().notNull().default(false),
    showRankings: boolean().notNull().default(false),
    revealPositions: jsonb().$type<RevealPositions>().notNull().default({}),
    /** The quiz's plot twists when the game started, so editing the quiz can't change a running game. */
    plotTwists: jsonb().$type<PlotTwistSettings>().notNull().default({}),
    /** Teams are placing their final wager (between the last two questions). */
    bettingOpen: boolean().notNull().default(false),
    finishedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [index().on(table.quizId)],
);

/**
 * A player (team) in a game. Players have no account: `id` is unguessable and creating a team hands out a secret token
 * once. Only its SHA-256 hash is stored, and every write for the team must send the token. Score and seconds used are
 * not stored here: they are summed from `answers`, so a client can never set them.
 */
export const teams = pgTable(
  'teams',
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: uuid()
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    name: varchar({ length: 100 }).notNull(),
    language: text(),
    tokenHash: char({ length: 64 }).notNull(),
    /** Points bet on the last question (final wager twist); `null` when the team did not bet. */
    wager: integer(),
    /** The rival this team voted for in the sabotage twist. */
    sabotageVoteId: uuid().references((): AnyPgColumn => teams.id, { onDelete: 'set null' }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index().on(table.gameId)],
);

/**
 * One row per team per question, written by the server: on submit (with `secondsUsed` and `isCorrect` computed from
 * the server clock), or with `answerIndex` null when answers are revealed and the team never answered (then
 * `secondsUsed` is the full duration).
 */
export const answers = pgTable(
  'answers',
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: uuid()
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    teamId: uuid()
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    /** Set to null when the question is deleted, so finished games keep their scores. */
    questionId: uuid().references(() => questions.id, { onDelete: 'set null' }),
    answerIndex: integer(),
    secondsUsed: integer().notNull(),
    isCorrect: boolean().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique().on(table.teamId, table.questionId), index().on(table.gameId, table.questionId)],
);

export const quizzesRelations = relations(quizzes, ({ one, many }) => ({
  owner: one(user, { fields: [quizzes.ownerId], references: [user.id] }),
  questions: many(questions),
  games: many(games),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  quiz: one(quizzes, { fields: [questions.quizId], references: [quizzes.id] }),
  translations: many(questionTranslations),
}));

export const questionTranslationsRelations = relations(questionTranslations, ({ one }) => ({
  question: one(questions, { fields: [questionTranslations.questionId], references: [questions.id] }),
}));

export const gamesRelations = relations(games, ({ one, many }) => ({
  quiz: one(quizzes, { fields: [games.quizId], references: [quizzes.id] }),
  teams: many(teams),
  answers: many(answers),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  game: one(games, { fields: [teams.gameId], references: [games.id] }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  game: one(games, { fields: [answers.gameId], references: [games.id] }),
  team: one(teams, { fields: [answers.teamId], references: [teams.id] }),
  question: one(questions, { fields: [answers.questionId], references: [questions.id] }),
}));
