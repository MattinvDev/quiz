import 'server-only';
import { and, count, eq } from 'drizzle-orm';

import { db } from '@/db';
import { answers, questions, teams } from '@/db/schema';
import type { RevealPositions } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import {
  activePlotTwists,
  type Ending,
  type PlotTwistKey,
  type TeamChoices,
  type TwistStatus,
} from '@/types/plot-twists';

import { listTeams, loadGame } from './games';
import { runPlotTwists } from './plot-twist-rules';
import { teamTokenMatches } from './tokens';

type Game = Awaited<ReturnType<typeof loadGame>>;

const twistStatus = (index: number, key: PlotTwistKey, reveal: RevealPositions): TwistStatus => {
  if (reveal.skippedTwists?.includes(key)) return 'skipped';
  if (reveal.twistsDone) return 'revealed';
  if (reveal.twist === undefined || index > reveal.twist) return 'pending';
  if (index < reveal.twist) return 'revealed';

  return reveal.twistRevealed ? 'revealed' : 'current';
};

/** The twist the game is on, while its result is not shown yet. */
const openTwist = (game: Game) => {
  const reveal = game.revealPositions;

  if (reveal.twistsDone || reveal.twist === undefined || reveal.twistRevealed) return undefined;

  return activePlotTwists(game.plotTwists)[reveal.twist];
};

/**
 * Every plot twist of the game with its status, and the scores with every revealed twist applied. Results are worked
 * out from the stored answers, bets and votes each time, so every screen sees the same numbers and nothing extra is
 * stored. Only the host (`withPreview`) gets the effects of twists that are not revealed yet.
 */
export const getEnding = async (gameId: string, withPreview: boolean): Promise<Ending> => {
  const game = await loadGame(gameId);
  const [scored, choices, answerRows, [{ questionCount }]] = await Promise.all([
    listTeams(gameId),
    db
      .select({ id: teams.id, wager: teams.wager, sabotageVoteId: teams.sabotageVoteId })
      .from(teams)
      .where(eq(teams.gameId, gameId)),
    db
      .select({
        teamId: answers.teamId,
        position: questions.position,
        answerIndex: answers.answerIndex,
        isCorrect: answers.isCorrect,
      })
      .from(answers)
      .innerJoin(questions, eq(questions.id, answers.questionId))
      .where(eq(answers.gameId, gameId)),
    db.select({ questionCount: count() }).from(questions).where(eq(questions.quizId, game.quizId)),
  ]);
  const choicesById = new Map(choices.map((choice) => [choice.id, choice]));
  const twistTeams = scored.map((team) => ({
    id: team.id,
    score: team.score,
    totalSecondsUsed: team.totalSecondsUsed,
    wager: choicesById.get(team.id)?.wager ?? null,
    sabotageVoteId: choicesById.get(team.id)?.sabotageVoteId ?? null,
  }));
  const reveal = game.revealPositions;
  const outcomes = runPlotTwists(
    { teams: twistTeams, answers: answerRows, questionCount },
    activePlotTwists(game.plotTwists),
    reveal.skippedTwists,
  );
  const totals = Object.fromEntries(twistTeams.map((team) => [team.id, team.score]));
  const twists = outcomes.map((outcome, index) => {
    const status = twistStatus(index, outcome.key, reveal);

    if (status === 'revealed') {
      for (const effect of outcome.effects) totals[effect.teamId] = effect.after;
    }

    const visible = status === 'revealed' || withPreview;

    return {
      key: outcome.key,
      points: outcome.points,
      status,
      effects: visible ? outcome.effects : null,
      ...(visible && outcome.questionNumber ? { questionNumber: outcome.questionNumber } : {}),
    };
  });

  return {
    twists,
    totals,
    wagersPlaced: twistTeams.filter(({ wager }) => (wager ?? 0) > 0).length,
    votesCast: twistTeams.filter(({ sabotageVoteId }) => sabotageVoteId !== null).length,
  };
};

const requireTeam = async (gameId: string, teamId: string, token: string | null) => {
  const team = await db.query.teams.findFirst({ where: and(eq(teams.id, teamId), eq(teams.gameId, gameId)) });

  if (!team) throw new HttpError(404, 'Team not found.');
  if (!teamTokenMatches(token, team.tokenHash)) throw new HttpError(403, 'Missing or wrong team token.');

  return team;
};

/** A team's bet on the last question; it can change its bet while betting is open. */
export const placeWager = async (gameId: string, teamId: string, amount: number, token: string | null) => {
  await requireTeam(gameId, teamId, token);

  const game = await loadGame(gameId);
  const twist = activePlotTwists(game.plotTwists).find(({ key }) => key === 'finalWager');

  if (!game.bettingOpen || !twist) throw new HttpError(409, 'Betting is closed.');
  if (amount > twist.points) throw new HttpError(422, `Bet at most ${twist.points} points.`);

  await db.update(teams).set({ wager: amount }).where(eq(teams.id, teamId));
};

/** A team's vote in the sabotage twist, for a rival in the same game; it can change its vote while voting is open. */
export const castSabotageVote = async (gameId: string, teamId: string, targetId: string, token: string | null) => {
  await requireTeam(gameId, teamId, token);

  const game = await loadGame(gameId);

  if (openTwist(game)?.key !== 'sabotage') throw new HttpError(409, 'Voting is closed.');
  if (targetId === teamId) throw new HttpError(422, 'Vote for another team.');

  const target = await db.query.teams.findFirst({ where: and(eq(teams.id, targetId), eq(teams.gameId, gameId)) });

  if (!target) throw new HttpError(422, 'That team is not in this game.');

  await db.update(teams).set({ sabotageVoteId: targetId }).where(eq(teams.id, teamId));
};

/** The team's own bet and vote, so its phone shows them again after a reload. */
export const getTeamChoices = async (gameId: string, teamId: string, token: string | null): Promise<TeamChoices> => {
  const team = await requireTeam(gameId, teamId, token);

  return { wager: team.wager, voteTeamId: team.sabotageVoteId };
};
