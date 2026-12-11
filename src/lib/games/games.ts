import 'server-only';
import { and, asc, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import { answers, games, MediaSource, questions, questionTranslations, quizzes, teams } from '@/db/schema';
import { QuestionEnum } from '@/enums/quiz-question';
import { HttpError } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { questionImageUrl } from '@/lib/media/images';
import { quizPlayIssues } from '@/lib/quizzes/quizzes';
import { activePlotTwists } from '@/types/plot-twists';
import type {
  Answer,
  AnswerPost,
  ClientSession,
  JoinGamePayload,
  MediaClip,
  Question,
  ServerSession,
  UpdateSessionPayload,
} from '@/types/quiz';
import { DEFAULT_QUIZ_BACKGROUND } from '@/types/quiz-backgrounds';

import { createJoinCode, createTeamToken, hashTeamToken, teamTokenMatches } from './tokens';

/** Answers sent this long after the timer ended still count (network delay, the client's assisted submit). */
const ANSWER_GRACE_MS = 3000;

type GameRow = typeof games.$inferSelect;
type QuizRow = typeof quizzes.$inferSelect;
type QuestionRow = typeof questions.$inferSelect & { translations: (typeof questionTranslations.$inferSelect)[] };

export const loadGame = async (gameId: string) => {
  const game = await db.query.games.findFirst({ where: eq(games.id, gameId), with: { quiz: true } });

  if (!game) throw new HttpError(404, 'Game not found.');

  return game;
};

const loadQuestions = (quizId: string): Promise<QuestionRow[]> =>
  db.query.questions.findMany({
    where: eq(questions.quizId, quizId),
    orderBy: [asc(questions.position)],
    with: { translations: true },
  });

/** The game with its quiz, after checking that the signed-in user owns the quiz (401/403/404 otherwise). */
export const requireGameOwner = async (gameId: string) => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in to host this game.');

  const game = await loadGame(gameId);

  if (game.quiz.ownerId !== session.user.id) throw new HttpError(403, 'This game belongs to another account.');

  return game;
};

export const isGameOwner = async (gameId: string) => {
  try {
    await requireGameOwner(gameId);

    return true;
  } catch {
    return false;
  }
};

const currentQuestionRow = (game: GameRow, quizQuestions: QuestionRow[]) =>
  game.currentQuestionPosition === null ? undefined : quizQuestions[game.currentQuestionPosition];

const toServerSession = (game: GameRow & { quiz: QuizRow }, quizQuestions: QuestionRow[]): ServerSession => {
  const current = currentQuestionRow(game, quizQuestions);

  return {
    id: game.id,
    quizTitle: game.quiz.title,
    screenLayout: game.quiz.theme.screenLayout ?? 'stage',
    background: game.quiz.theme.background ?? DEFAULT_QUIZ_BACKGROUND,
    joinCode: game.joinCode,
    languages: game.quiz.languages,
    currentQuestion: game.currentQuestionPosition === null ? null : game.currentQuestionPosition + 1,
    active: game.status !== 'finished',
    currentQuestionEndTime: game.currentQuestionEndsAt?.toISOString() ?? null,
    videoPlaying: game.videoPlaying,
    videoFinished: game.videoFinished,
    showTeams: game.showTeams,
    showAnswers: game.showAnswers,
    showRankings: game.showRankings,
    revealPositions: game.revealPositions,
    plotTwists: activePlotTwists(game.plotTwists),
    bettingOpen: game.bettingOpen,
    currentCorrectAnswerIndex: game.showAnswers && current ? current.correctAnswerIndex : null,
  };
};

const toQuestion = (row: QuestionRow, number: number, languages: string[], withCorrectAnswer: boolean): Question => {
  const translations = Object.fromEntries(
    row.translations.map(({ language, text, answers: answerTexts }) => [language, { text, answers: answerTexts }]),
  );
  const fallback = translations[languages[0]] ?? Object.values(translations)[0] ?? { text: '', answers: [] };

  return {
    id: number,
    type: row.type as QuestionEnum,
    duration: row.durationSeconds,
    correctAnswerIndex: withCorrectAnswer ? row.correctAnswerIndex : -1,
    text: fallback.text,
    answers: fallback.answers,
    translations,
    videoStart: row.media?.start ? toClip(row.id, 'start', row.media.start) : null,
    videoEnd: row.media?.end ? toClip(row.id, 'end', row.media.end) : null,
    videoStartThumbnail: row.media?.start
      ? (row.media.startThumbnailUrl ?? defaultThumbnail(row.id, 'start', row.media.start))
      : null,
    videoEndThumbnail: row.media?.end
      ? (row.media.endThumbnailUrl ?? defaultThumbnail(row.id, 'end', row.media.end))
      : null,
    image: row.type === 'abcd' ? questionImageUrl(row.id, row.image) : null,
  };
};

const jellyfinPath = (questionId: string, clip: 'start' | 'end') => `/api/media/jellyfin/${questionId}/${clip}`;

const toClip = (questionId: string, clip: 'start' | 'end', source: MediaSource): MediaClip => {
  switch (source.provider) {
    case 'jellyfin':
      return { provider: 'url', url: `${jellyfinPath(questionId, clip)}/main.m3u8` };
    case 'youtube':
      return {
        provider: 'youtube',
        videoId: source.videoId,
        startSeconds: source.startSeconds,
        endSeconds: source.endSeconds,
      };
    case 'url':
      return { provider: 'url', url: source.url };
  }
};

const defaultThumbnail = (questionId: string, clip: 'start' | 'end', source: MediaSource) => {
  if (source.provider === 'jellyfin') return `${jellyfinPath(questionId, clip)}/thumbnail`;
  if (source.provider === 'youtube') return `https://i.ytimg.com/vi/${source.videoId}/hqdefault.jpg`;

  return null;
};

export const getServerSession = async (gameId: string) => {
  const game = await loadGame(gameId);

  return toServerSession(game, await loadQuestions(game.quizId));
};

/** Questions of the game's quiz; only the owner gets the correct answers. */
export const getQuestions = async (gameId: string, withCorrectAnswers: boolean) => {
  const game = await loadGame(gameId);
  const quizQuestions = await loadQuestions(game.quizId);

  return quizQuestions.map((row, index) => toQuestion(row, index + 1, game.quiz.languages, withCorrectAnswers));
};

const teamColumns = {
  id: teams.id,
  sessionId: teams.gameId,
  name: teams.name,
  language: teams.language,
  score: sql<number>`count(*) filter (where ${answers.isCorrect})`.mapWith(Number),
  // Questions are numbered by position, so "before the current question" is a lower position.
  previousScore:
    sql<number>`count(*) filter (where ${answers.isCorrect} and ${questions.position} < ${games.currentQuestionPosition})`.mapWith(
      Number,
    ),
  totalSecondsUsed: sql<number>`coalesce(sum(${answers.secondsUsed}), 0)`.mapWith(Number),
};

/** Teams with their answers and the answers' questions, for `teamColumns`. */
const selectTeams = () =>
  db
    .select(teamColumns)
    .from(teams)
    .innerJoin(games, eq(games.id, teams.gameId))
    .leftJoin(answers, eq(answers.teamId, teams.id))
    .leftJoin(questions, eq(questions.id, answers.questionId))
    .$dynamic();

export const listTeams = async (gameId: string): Promise<ClientSession[]> =>
  selectTeams().where(eq(teams.gameId, gameId)).groupBy(teams.id, games.id).orderBy(asc(teams.createdAt));

export const getTeam = async (teamId: string): Promise<ClientSession> => {
  const [team] = await selectTeams().where(eq(teams.id, teamId)).groupBy(teams.id, games.id);

  if (!team) throw new HttpError(404, 'Team not found.');

  return team;
};

export const listAnswers = async (gameId: string, questionNumber: number): Promise<Answer[]> => {
  const game = await loadGame(gameId);
  const question = (await loadQuestions(game.quizId))[questionNumber - 1];

  if (!question) return [];

  const rows = await db
    .select({ id: answers.id, clientId: answers.teamId, answerIndex: answers.answerIndex })
    .from(answers)
    .where(and(eq(answers.gameId, gameId), eq(answers.questionId, question.id)));

  return rows.map((row) => ({ ...row, serverSessionId: gameId, questionId: questionNumber }));
};

/** Records "no answer" (full duration, not correct) for every team that did not answer the question. */
const recordMissingAnswers = async (gameId: string, question: QuestionRow) => {
  await db
    .insert(answers)
    .select(
      db
        .select({
          id: sql`gen_random_uuid()`.as('id'),
          gameId: teams.gameId,
          teamId: teams.id,
          questionId: sql`${question.id}::uuid`.as('question_id'),
          answerIndex: sql`null::integer`.as('answer_index'),
          secondsUsed: sql`${question.durationSeconds}::integer`.as('seconds_used'),
          isCorrect: sql`false`.as('is_correct'),
          createdAt: sql`now()`.as('created_at'),
        })
        .from(teams)
        .where(eq(teams.gameId, gameId)),
    )
    .onConflictDoNothing();
};

/** Applies a host action (see `updateSessionPayloadSchema`); the caller has checked ownership. */
export const updateGame = async (game: GameRow & { quiz: QuizRow }, payload: Omit<UpdateSessionPayload, 'id'>) => {
  const quizQuestions = await loadQuestions(game.quizId);
  const set: Partial<typeof games.$inferInsert> = {};

  if (payload.currentQuestion !== undefined) {
    if (payload.currentQuestion !== null && payload.currentQuestion > quizQuestions.length) {
      throw new HttpError(422, 'This quiz has no question with that number.');
    }

    const position = payload.currentQuestion === null ? null : payload.currentQuestion - 1;

    if (position !== game.currentQuestionPosition) {
      // Every question starts without a timer or video state of the previous one.
      Object.assign(set, { currentQuestionEndsAt: null, videoPlaying: false, videoFinished: false });
    }

    set.currentQuestionPosition = position;

    if (position !== null && game.status === 'lobby') set.status = 'running';
  }

  if (payload.active === false && game.status !== 'finished') {
    set.status = 'finished';
    set.finishedAt = new Date();
  }

  for (const key of [
    'videoPlaying',
    'videoFinished',
    'showTeams',
    'showAnswers',
    'showRankings',
    'bettingOpen',
  ] as const) {
    if (payload[key] !== undefined) set[key] = payload[key];
  }

  if (payload.revealPositions) set.revealPositions = payload.revealPositions;

  const position =
    set.currentQuestionPosition !== undefined ? set.currentQuestionPosition : game.currentQuestionPosition;
  const current = position === null ? undefined : quizQuestions[position];

  if (payload.currentQuestionEndTime === null) set.currentQuestionEndsAt = null;

  if (payload.startTimer && current) {
    set.currentQuestionEndsAt = new Date(Date.now() + current.durationSeconds * 1000);
  }

  if (payload.endTimerNow && (set.currentQuestionEndsAt ?? game.currentQuestionEndsAt)) {
    set.currentQuestionEndsAt = new Date();
  }

  if (Object.keys(set).length > 0) {
    await db.update(games).set(set).where(eq(games.id, game.id));
  }

  if (set.showAnswers && !game.showAnswers && current) {
    await recordMissingAnswers(game.id, current);
  }
};

/** Creates a new game for a quiz the signed-in user owns, with a unique join code. */
export const createGame = async (quizId: string, ownerId: string) => {
  const quiz = await db.query.quizzes.findFirst({ where: eq(quizzes.id, quizId) });

  if (!quiz) throw new HttpError(404, 'Quiz not found.');
  if (quiz.ownerId !== ownerId) throw new HttpError(403, 'This quiz belongs to another account.');

  const issues = await quizPlayIssues(quiz.id, quiz.languages);

  if (issues.length > 0) throw new HttpError(422, issues.join(' '), issues);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [game] = await db
      .insert(games)
      .values({ quizId, joinCode: createJoinCode(), plotTwists: quiz.plotTwists })
      .onConflictDoNothing({ target: games.joinCode })
      .returning({ id: games.id });

    if (game) return game;
  }

  throw new HttpError(500, 'Could not create a unique join code.');
};

export const joinGame = async ({ joinCode, name, language }: JoinGamePayload) => {
  const game = await db.query.games.findFirst({ where: eq(games.joinCode, joinCode), with: { quiz: true } });

  if (!game || game.status === 'finished') throw new HttpError(404, 'No active game with this code.');

  const token = createTeamToken();
  const teamLanguage = language && game.quiz.languages.includes(language) ? language : game.quiz.languages[0];
  const [team] = await db
    .insert(teams)
    .values({ gameId: game.id, name: name.trim(), language: teamLanguage, tokenHash: hashTeamToken(token) })
    .returning({ id: teams.id });

  return { id: team.id, sessionId: game.id, token };
};

/** Stores a team's answer to the current question; seconds used and correctness come from the server. */
export const submitAnswer = async (
  gameId: string,
  { clientId, questionId, answerIndex }: AnswerPost,
  token: string | null,
) => {
  const team = await db.query.teams.findFirst({ where: and(eq(teams.id, clientId), eq(teams.gameId, gameId)) });

  if (!team) throw new HttpError(404, 'Team not found.');
  if (!teamTokenMatches(token, team.tokenHash)) throw new HttpError(403, 'Missing or wrong team token.');

  const game = await loadGame(gameId);
  const question = currentQuestionRow(game, await loadQuestions(game.quizId));
  const endsAt = game.currentQuestionEndsAt?.getTime();
  const now = Date.now();

  if (game.status === 'finished' || !question || game.currentQuestionPosition !== questionId - 1) {
    throw new HttpError(409, 'This question is not open.');
  }

  if (endsAt === undefined || game.showAnswers || now > endsAt + ANSWER_GRACE_MS) {
    throw new HttpError(409, 'Answering this question is closed.');
  }

  const remainingSeconds = Math.max(0, Math.trunc((endsAt - now) / 1000));
  const [answer] = await db
    .insert(answers)
    .values({
      gameId,
      teamId: team.id,
      questionId: question.id,
      answerIndex,
      secondsUsed: Math.max(0, question.durationSeconds - remainingSeconds),
      isCorrect: answerIndex === question.correctAnswerIndex,
    })
    .onConflictDoNothing()
    .returning({ id: answers.id });

  if (!answer) throw new HttpError(409, 'This team already answered this question.');

  return { id: answer.id, clientId: team.id, serverSessionId: gameId, questionId, answerIndex } satisfies Answer;
};
