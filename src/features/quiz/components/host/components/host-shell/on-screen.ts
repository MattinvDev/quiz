import { ServerSession } from '@/types/quiz';

export type OnScreen =
  | { view: 'lobby' | 'teams' | 'ranking' | 'podium' | 'betting' | 'twist' | 'answers' }
  | { view: 'question'; number: number };

/** What the big screen shows right now; mirrors the order in the big screen's `ScreenProvider`. */
export const getOnScreen = (serverSession: ServerSession | undefined, isFinalQuestion: boolean): OnScreen => {
  if (!serverSession) return { view: 'lobby' };

  const { showRankings, revealPositions, showTeams, currentQuestion, showAnswers } = serverSession;

  if (serverSession.bettingOpen) return { view: 'betting' };
  if (isFinalQuestion && showRankings) return { view: 'podium' };
  if (isFinalQuestion && revealPositions?.twist !== undefined) return { view: 'twist' };
  if (showRankings) return { view: 'ranking' };
  if (showTeams) return { view: 'teams' };
  if (currentQuestion == undefined) return { view: 'lobby' };
  if (showAnswers) return { view: 'answers' };

  return { view: 'question', number: currentQuestion };
};
