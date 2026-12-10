'use client';

import React from 'react';

import Corrections from '@/features/quiz/components/server/components/screens/corrections/corrections';
import Podium from '@/features/quiz/components/server/components/screens/podium/podium';
import ServerQuestion from '@/features/quiz/components/server/components/screens/server-question/server-question';
import SpeedPodium from '@/features/quiz/components/server/components/screens/speed-podium/speed-podium';
import StartScreen from '@/features/quiz/components/server/components/screens/start-screen/start-screen';
import TeamOverview from '@/features/quiz/components/server/components/screens/team-overview/team-overview';
import UltimateWinner from '@/features/quiz/components/server/components/screens/ultimate-winner/ultimate-winner';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';

const ScreenProvider = () => {
  const { serverSession, isFinalQuestion, clientSessions } = useQuizServerContext();
  const { currentQuestion, showTeams, showRankings, revealPositions } = serverSession ?? {};
  const revealedTeamCount = Math.min(clientSessions?.length ?? 0, 3);
  const allBasicRevealed =
    revealedTeamCount >= 3
      ? Boolean(revealPositions?.first && revealPositions?.second && revealPositions?.third)
      : revealedTeamCount === 2
        ? Boolean(revealPositions?.first && revealPositions?.second)
        : revealedTeamCount === 1
          ? Boolean(revealPositions?.first)
          : false;

  if (isFinalQuestion && showRankings) {
    return <Podium />;
  }

  if (isFinalQuestion && revealPositions?.ultimateWinner) {
    return <UltimateWinner />;
  }

  if (isFinalQuestion && revealPositions?.correction) {
    return <Corrections />;
  }

  if (isFinalQuestion && allBasicRevealed && !showRankings) {
    return <SpeedPodium />;
  }

  if (showRankings) {
    return <TeamOverview showScores />;
  }

  if (showTeams) {
    return <TeamOverview />;
  }

  if (currentQuestion == undefined) {
    return <StartScreen />;
  }

  return <ServerQuestion />;
};

export default ScreenProvider;
