import type { ActivePlotTwist, PlotTwistKey, TwistEffect } from '@/types/plot-twists';
import type { ClientSession, RevealPositions, ServerSession, UpdateSessionPayload } from '@/types/quiz';

export const TWIST_EMOJI: Record<PlotTwistKey, string> = {
  snoozers: '😴',
  hotStreak: '🔥',
  loneWolf: '🐺',
  hardestQuestion: '🧠',
  doubleFinal: '🎯',
  finalWager: '💰',
  speed: '🏎️',
  sabotage: '🗳️',
  robinHood: '🏹',
};

export type TwistStage = {
  index: number;
  /** Position among the twists that are not skipped, starting at 1, and how many those are. */
  number: number;
  total: number;
  twist: ActivePlotTwist;
  revealed: boolean;
};

const skippedOf = (serverSession: ServerSession) => serverSession.revealPositions.skippedTwists ?? [];

/** Indexes of the twists that will be played, in order. */
const playedIndexes = (serverSession: ServerSession) => {
  const skipped = skippedOf(serverSession);

  return serverSession.plotTwists.flatMap(({ key }, index) => (skipped.includes(key) ? [] : [index]));
};

/** The plot twist on screen, or `undefined` outside the twists. */
export const getTwistStage = (serverSession: ServerSession | undefined): TwistStage | undefined => {
  const index = serverSession?.revealPositions.twist;
  const twist = index === undefined ? undefined : serverSession?.plotTwists[index];

  if (!serverSession || index === undefined || !twist || serverSession.revealPositions.twistsDone) return undefined;

  const played = playedIndexes(serverSession);

  return {
    index,
    number: played.indexOf(index) + 1,
    total: played.length,
    twist,
    revealed: Boolean(serverSession.revealPositions.twistRevealed),
  };
};

type EndingStep = Pick<UpdateSessionPayload, 'revealPositions' | 'showRankings'>;

/** Moves to the first twist after `afterIndex` that is not skipped, or after the last one to the podium. */
const moveOn = (revealPositions: RevealPositions, serverSession: ServerSession, afterIndex: number): EndingStep => {
  const next = playedIndexes(serverSession).find((index) => index > afterIndex);

  return next === undefined
    ? { revealPositions: { ...revealPositions, twistsDone: true }, showRankings: true }
    : { revealPositions: { ...revealPositions, twist: next, twistRevealed: false }, showRankings: false };
};

/**
 * The host's next steps at the end of the game, as the payload to send. The reveal state is always sent whole (the
 * server replaces it).
 */
export const endingSteps = (serverSession: ServerSession) => {
  const revealPositions = serverSession.revealPositions;
  const current = revealPositions.twist ?? -1;

  return {
    /** After the last question's answers: the first twist, or straight to the podium when there are none. */
    start: () => moveOn(revealPositions, serverSession, -1),
    reveal: (): EndingStep => ({ revealPositions: { ...revealPositions, twistRevealed: true } }),
    next: () => moveOn(revealPositions, serverSession, current),
    skip: (key: PlotTwistKey) =>
      moveOn({ ...revealPositions, skippedTwists: [...skippedOf(serverSession), key] }, serverSession, current),
  };
};

/** Whether any plot twist will be (or was) played: on and not skipped. */
export const hasPlotTwists = (serverSession: ServerSession | undefined) =>
  Boolean(serverSession?.plotTwists.some(({ key }) => !serverSession.revealPositions.skippedTwists?.includes(key)));

/** Whether the final wager is played: on and not skipped. */
export const hasFinalWager = (serverSession: ServerSession | undefined) =>
  Boolean(
    serverSession?.plotTwists.some(({ key }) => key === 'finalWager') &&
    !serverSession.revealPositions.skippedTwists?.includes('finalWager'),
  );

/** Teams by their score after the revealed twists, highest first. */
export const standings = (teams: ClientSession[] | undefined, totals: Record<string, number> | undefined) =>
  [...(teams ?? [])]
    .map((team) => ({ ...team, score: totals?.[team.id] ?? team.score }))
    .sort((a, b) => b.score - a.score);

/** Team name per effect, for the lists on every screen. */
export const withNames = (effects: TwistEffect[] | null | undefined, teams: ClientSession[] | undefined) =>
  (effects ?? []).map((effect) => ({
    ...effect,
    name: teams?.find(({ id }) => id === effect.teamId)?.name ?? '?',
  }));
