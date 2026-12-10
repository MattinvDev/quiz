import 'server-only';
import { asc, count, desc, eq, inArray } from 'drizzle-orm';

import { db } from '@/db';
import { games, questions, quizzes, teams } from '@/db/schema';
import { questionIssues } from '@/types/editor';

import { toEditorQuestion } from './quizzes';

export type GameStatus = (typeof games.$inferSelect)['status'];

export type QuizSummary = {
  id: string;
  title: string;
  languages: string[];
  questionCount: number;
  videoCount: number;
  incompleteCount: number;
  gameCount: number;
  /** A game that has not finished yet (lobby or running), to jump back into. */
  openGameId: string | null;
  updatedAt: string;
};

export type GameSummary = {
  id: string;
  quizId: string;
  quizTitle: string;
  joinCode: string;
  status: GameStatus;
  teamCount: number;
  createdAt: string;
  finishedAt: string | null;
};

export const listQuizSummaries = async (ownerId: string): Promise<QuizSummary[]> => {
  const rows = await db.query.quizzes.findMany({
    where: eq(quizzes.ownerId, ownerId),
    orderBy: [desc(quizzes.updatedAt)],
    with: {
      questions: { orderBy: [asc(questions.position)], with: { translations: true } },
      games: { columns: { id: true, status: true, createdAt: true }, orderBy: [desc(games.createdAt)] },
    },
  });

  return rows.map((quiz) => ({
    id: quiz.id,
    title: quiz.title,
    languages: quiz.languages,
    questionCount: quiz.questions.length,
    videoCount: quiz.questions.filter(({ type }) => type === 'video').length,
    incompleteCount: quiz.questions.filter(
      (question) => questionIssues(toEditorQuestion(question), quiz.languages).length > 0,
    ).length,
    gameCount: quiz.games.length,
    openGameId: quiz.games.find(({ status }) => status !== 'finished')?.id ?? null,
    updatedAt: quiz.updatedAt.toISOString(),
  }));
};

export const listGames = async (ownerId: string, limit?: number): Promise<GameSummary[]> => {
  const base = db
    .select({
      id: games.id,
      quizId: games.quizId,
      quizTitle: quizzes.title,
      joinCode: games.joinCode,
      status: games.status,
      createdAt: games.createdAt,
      finishedAt: games.finishedAt,
    })
    .from(games)
    .innerJoin(quizzes, eq(quizzes.id, games.quizId))
    .where(eq(quizzes.ownerId, ownerId))
    .orderBy(desc(games.createdAt));
  const rows = await (limit ? base.limit(limit) : base);
  const teamCounts =
    rows.length === 0
      ? []
      : await db
          .select({ gameId: teams.gameId, total: count() })
          .from(teams)
          .where(
            inArray(
              teams.gameId,
              rows.map(({ id }) => id),
            ),
          )
          .groupBy(teams.gameId);
  const teamsByGame = new Map(teamCounts.map(({ gameId, total }) => [gameId, total]));

  return rows.map((row) => ({
    ...row,
    teamCount: teamsByGame.get(row.id) ?? 0,
    createdAt: row.createdAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
  }));
};

export const getTeamTotal = async (ownerId: string) => {
  const [{ total }] = await db
    .select({ total: count() })
    .from(teams)
    .innerJoin(games, eq(games.id, teams.gameId))
    .innerJoin(quizzes, eq(quizzes.id, games.quizId))
    .where(eq(quizzes.ownerId, ownerId));

  return total;
};
