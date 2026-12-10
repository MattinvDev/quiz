import { ClientSession } from '@/types/quiz';

export const SPEED_CORRECTION_BONUS = 2;

export type SpeedCorrection = {
  id: string;
  name: string;
  beforeScore: number;
  afterScore: number;
  scoreDelta: number;
};

/**
 * Determines the slowest and fastest team based on `totalSecondsUsed` and
 * derives the score correction (-2 for slowest, +2 for fastest) for each.
 *
 * This is computed on the fly from the original, persisted scores rather
 * than being written back to the database — the correction only "exists"
 * locally, for as long as the corrections/ultimate-winner screens need it.
 */
export const getSpeedCorrections = (clientSessions?: ClientSession[]): SpeedCorrection[] => {
  // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
  // falsy/unstarted sessions and shouldn't be part of the speed ranking.
  const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed) ?? [];

  if (validSessions.length === 0) return [];

  const slowestSession = [...validSessions].sort((a, b) => b.totalSecondsUsed - a.totalSecondsUsed)[0];
  const fastestSession = [...validSessions].sort((a, b) => a.totalSecondsUsed - b.totalSecondsUsed)[0];

  const correctionMap = new Map<string, SpeedCorrection>();

  if (slowestSession) {
    correctionMap.set(slowestSession.id, {
      id: slowestSession.id,
      name: slowestSession.name,
      beforeScore: slowestSession.score,
      afterScore: slowestSession.score - SPEED_CORRECTION_BONUS,
      scoreDelta: -SPEED_CORRECTION_BONUS,
    });
  }

  if (fastestSession && fastestSession.id !== slowestSession.id) {
    correctionMap.set(fastestSession.id, {
      id: fastestSession.id,
      name: fastestSession.name,
      beforeScore: fastestSession.score,
      afterScore: fastestSession.score + SPEED_CORRECTION_BONUS,
      scoreDelta: SPEED_CORRECTION_BONUS,
    });
  }

  return Array.from(correctionMap.values());
};

/**
 * Returns `clientSessions` with the speed corrections applied to the `score`
 * field, without persisting anything — used so screens further down the
 * flow (e.g. the ultimate winner reveal) can "remember" the correction.
 */
export const getCorrectedClientSessions = (clientSessions?: ClientSession[]): ClientSession[] => {
  if (!clientSessions) return [];

  const corrections = getSpeedCorrections(clientSessions);
  const correctionMap = new Map(corrections.map((correction) => [correction.id, correction]));

  return clientSessions.map((session) => {
    const correction = correctionMap.get(session.id);

    return correction ? { ...session, score: correction.afterScore } : session;
  });
};
