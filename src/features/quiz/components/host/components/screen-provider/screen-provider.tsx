'use client';

import React from 'react';

import Corrections from '@/features/quiz/components/host/components/screens/corrections/corrections';
import GameOver from '@/features/quiz/components/host/components/screens/game-over/game-over';
import Question from '@/features/quiz/components/host/components/screens/question/question';
import Rankings from '@/features/quiz/components/host/components/screens/rankings/rankings';
import SpeedPodium from '@/features/quiz/components/host/components/screens/speed-podium/speed-podium';
import StartScreen from '@/features/quiz/components/host/components/screens/start-screen/start-screen';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';

const ScreenProvider = () => {
  const { serverSession, isFinalQuestion, clientSessions } = useQuizHostContext();
  const { currentQuestion, showRankings, revealPositions } = serverSession ?? {};
  const revealedTeamCount = Math.min(clientSessions?.length ?? 0, 3);
  const allBasicRevealed =
    revealedTeamCount >= 3
      ? Boolean(revealPositions?.first && revealPositions?.second && revealPositions?.third)
      : revealedTeamCount === 2
        ? Boolean(revealPositions?.first && revealPositions?.second)
        : revealedTeamCount === 1
          ? Boolean(revealPositions?.first)
          : false;

  if (serverSession?.active === false) {
    return <GameOver />;
  }

  if (showRankings) {
    return <Rankings />;
  }

  if (isFinalQuestion && revealPositions?.correction) {
    return <Corrections />;
  }

  if (isFinalQuestion && allBasicRevealed && !showRankings) {
    return <SpeedPodium />;
  }

  if (currentQuestion != undefined) {
    return <Question questionId={currentQuestion} />;
  }

  if (currentQuestion === null) {
    return <StartScreen />;
  }

  return <div></div>;
};

export default ScreenProvider;
