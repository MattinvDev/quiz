import type { ActivePlotTwist, PlotTwistKey, TwistEffect } from '@/types/plot-twists';

/** One team as the twists see it. */
export type TwistTeam = {
  id: string;
  score: number;
  totalSecondsUsed: number;
  wager: number | null;
  sabotageVoteId: string | null;
};

/** One answer row; `position` is the question's 0-based place in the quiz. */
export type TwistAnswer = {
  teamId: string;
  position: number;
  answerIndex: number | null;
  isCorrect: boolean;
};

export type TwistInput = {
  teams: TwistTeam[];
  answers: TwistAnswer[];
  questionCount: number;
};

/** A twist's effects before scores are attached: who gets how much, and what earned it. */
type RawEffect = { teamId: string; delta: number; count?: number };

export type TwistOutcome = {
  key: PlotTwistKey;
  points: number;
  effects: TwistEffect[];
  questionNumber?: number;
};

const correctBy = (answers: TwistAnswer[], teamId: string, position: number) =>
  answers.some((answer) => answer.teamId === teamId && answer.position === position && answer.isCorrect);

/** Teams whose value is the highest (or lowest); none when every team has the same value. */
const extremes = <T>(items: T[], valueOf: (item: T) => number, pick: 'max' | 'min') => {
  const values = items.map(valueOf);
  const target = pick === 'max' ? Math.max(...values) : Math.min(...values);

  if (items.length < 2 || values.every((value) => value === target)) return [];

  return items.filter((item) => valueOf(item) === target);
};

const rules: Record<
  PlotTwistKey,
  (
    input: TwistInput,
    points: number,
    totals: Map<string, number>,
  ) => {
    effects: RawEffect[];
    questionNumber?: number;
  }
> = {
  /** −points for every question a team let run out. */
  snoozers: ({ teams, answers }, points) => ({
    effects: teams.flatMap((team) => {
      const missed = answers.filter((answer) => answer.teamId === team.id && answer.answerIndex === null).length;

      return missed > 0 ? [{ teamId: team.id, delta: -points * missed, count: missed }] : [];
    }),
  }),

  /** +points for the longest run of correct answers in a row (every team that shares it). */
  hotStreak: ({ teams, answers, questionCount }, points) => {
    const streaks = teams.map((team) => {
      let best = 0;
      let run = 0;

      for (let position = 0; position < questionCount; position += 1) {
        run = correctBy(answers, team.id, position) ? run + 1 : 0;
        best = Math.max(best, run);
      }

      return { teamId: team.id, streak: best };
    });
    const longest = Math.max(0, ...streaks.map(({ streak }) => streak));

    // A streak of one is no streak.
    if (longest < 2) return { effects: [] };

    return {
      effects: streaks
        .filter(({ streak }) => streak === longest)
        .map(({ teamId }) => ({ teamId, delta: points, count: longest })),
    };
  },

  /** +points for every question only this team got right. */
  loneWolf: ({ teams, answers, questionCount }, points) => {
    if (teams.length < 2) return { effects: [] };

    const alone = new Map<string, number>();

    for (let position = 0; position < questionCount; position += 1) {
      const right = teams.filter((team) => correctBy(answers, team.id, position));

      if (right.length === 1) alone.set(right[0].id, (alone.get(right[0].id) ?? 0) + 1);
    }

    return {
      effects: [...alone].map(([teamId, count]) => ({ teamId, delta: points * count, count })),
    };
  },

  /** +points for the teams that got the question right that the fewest teams got right (the later one on a tie). */
  hardestQuestion: ({ teams, answers, questionCount }, points) => {
    let hardest: { position: number; right: TwistTeam[] } | undefined;

    for (let position = 0; position < questionCount; position += 1) {
      const right = teams.filter((team) => correctBy(answers, team.id, position));

      if (right.length > 0 && (!hardest || right.length <= hardest.right.length)) hardest = { position, right };
    }

    // When every team got even the hardest one right, it wasn't hard.
    if (!hardest || hardest.right.length === teams.length) return { effects: [] };

    return {
      effects: hardest.right.map((team) => ({ teamId: team.id, delta: points })),
      questionNumber: hardest.position + 1,
    };
  },

  /** The last question counts double: +points for getting it right. */
  doubleFinal: ({ teams, answers, questionCount }, points) => ({
    effects: teams
      .filter((team) => correctBy(answers, team.id, questionCount - 1))
      .map((team) => ({ teamId: team.id, delta: points })),
  }),

  /** Each team's bet on the last question: won when right, lost when wrong. */
  finalWager: ({ teams, answers, questionCount }, points) => ({
    effects: teams.flatMap((team) => {
      const bet = Math.min(team.wager ?? 0, points);

      if (bet <= 0) return [];

      return [{ teamId: team.id, delta: correctBy(answers, team.id, questionCount - 1) ? bet : -bet, count: bet }];
    }),
  }),

  /** Fastest team over the whole quiz +points, slowest −points. Teams that never answered don't count. */
  speed: ({ teams }, points) => {
    const timed = teams.filter((team) => team.totalSecondsUsed > 0);

    return {
      effects: [
        ...extremes(timed, (team) => team.totalSecondsUsed, 'min').map((team) => ({
          teamId: team.id,
          delta: points,
          count: team.totalSecondsUsed,
        })),
        ...extremes(timed, (team) => team.totalSecondsUsed, 'max').map((team) => ({
          teamId: team.id,
          delta: -points,
          count: team.totalSecondsUsed,
        })),
      ],
    };
  },

  /** The team (or teams) with the most votes from their rivals loses points. */
  sabotage: ({ teams }, points) => {
    const votes = new Map<string, number>();

    for (const team of teams) {
      if (team.sabotageVoteId && team.sabotageVoteId !== team.id) {
        votes.set(team.sabotageVoteId, (votes.get(team.sabotageVoteId) ?? 0) + 1);
      }
    }

    const most = Math.max(0, ...votes.values());

    if (most === 0) return { effects: [] };

    return {
      effects: [...votes]
        .filter(([teamId, count]) => count === most && teams.some(({ id }) => id === teamId))
        .map(([teamId, count]) => ({ teamId, delta: -points, count })),
    };
  },

  /** The leader (by the scores so far, earlier twists included) hands points to the team in last place. */
  robinHood: ({ teams }, points, totals) => {
    const scoreOf = (team: TwistTeam) => totals.get(team.id) ?? team.score;
    const leaders = extremes(teams, scoreOf, 'max');
    const last = extremes(teams, scoreOf, 'min');

    if (leaders.length === 0 || last.length === 0) return { effects: [] };

    // Several leaders each give; several last teams share what they give, rounded down.
    const given = points * leaders.length;
    const share = Math.floor(given / last.length);

    return {
      effects: [
        ...leaders.map((team) => ({ teamId: team.id, delta: -points })),
        ...(share > 0 ? last.map((team) => ({ teamId: team.id, delta: share })) : []),
      ],
    };
  },
};

/**
 * Runs the active twists in order on top of the base scores. A skipped twist changes nothing; every later twist sees
 * the scores the earlier ones left.
 */
export const runPlotTwists = (input: TwistInput, twists: ActivePlotTwist[], skipped: PlotTwistKey[] = []) => {
  const totals = new Map(input.teams.map((team) => [team.id, team.score]));

  return twists.map(({ key, points }): TwistOutcome => {
    if (skipped.includes(key)) return { key, points, effects: [] };

    const { effects, questionNumber } = rules[key](input, points, totals);

    return {
      key,
      points,
      questionNumber,
      effects: effects
        .filter(({ delta }) => delta !== 0)
        .map((effect) => {
          const before = totals.get(effect.teamId) ?? 0;
          const after = before + effect.delta;

          totals.set(effect.teamId, after);

          return { ...effect, before, after };
        }),
    };
  });
};
