import { ClientSession, ServerSession } from '@/types/quiz';

export type OnScreen =
  | { view: 'lobby' | 'teams' | 'ranking' | 'podium' | 'speed' | 'corrections' | 'winner' | 'answers' }
  | { view: 'question'; number: number };

const basicRevealDone = (serverSession: ServerSession, teamCount: number) => {
  const { first, second, third } = serverSession.revealPositions ?? {};
  const shown = Math.min(teamCount, 3);

  return shown >= 3 ? !!(first && second && third) : shown === 2 ? !!(first && second) : shown === 1 && !!first;
};

/** What the big screen shows right now; mirrors the order in the big screen's `ScreenProvider`. */
export const getOnScreen = (
  serverSession: ServerSession | undefined,
  isFinalQuestion: boolean,
  clientSessions: ClientSession[] | undefined,
): OnScreen => {
  if (!serverSession) return { view: 'lobby' };

  const { showRankings, revealPositions, showTeams, currentQuestion, showAnswers } = serverSession;

  if (isFinalQuestion && showRankings) return { view: 'podium' };
  if (isFinalQuestion && revealPositions?.ultimateWinner) return { view: 'winner' };
  if (isFinalQuestion && revealPositions?.correction) return { view: 'corrections' };
  if (isFinalQuestion && basicRevealDone(serverSession, clientSessions?.length ?? 0)) return { view: 'speed' };
  if (showRankings) return { view: 'ranking' };
  if (showTeams) return { view: 'teams' };
  if (currentQuestion == undefined) return { view: 'lobby' };
  if (showAnswers) return { view: 'answers' };

  return { view: 'question', number: currentQuestion };
};
