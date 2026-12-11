'use client';

import React from 'react';

import Betting from '@/features/quiz/components/server/components/screens/betting/betting';
import PlotTwist from '@/features/quiz/components/server/components/screens/plot-twist/plot-twist';
import Podium from '@/features/quiz/components/server/components/screens/podium/podium';
import ServerQuestion from '@/features/quiz/components/server/components/screens/server-question/server-question';
import StartScreen from '@/features/quiz/components/server/components/screens/start-screen/start-screen';
import TeamOverview from '@/features/quiz/components/server/components/screens/team-overview/team-overview';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import { QuizBackgroundProvider } from '@/features/quiz/components/shared/main/quiz-page/quiz-background';

const Screen = () => {
  const { serverSession, isFinalQuestion } = useQuizServerContext();
  const { currentQuestion, showTeams, showRankings, revealPositions, bettingOpen } = serverSession ?? {};

  // The order matches the host's `getOnScreen`.
  if (bettingOpen) {
    return <Betting />;
  }

  if (isFinalQuestion && showRankings) {
    return <Podium />;
  }

  if (isFinalQuestion && revealPositions?.twist !== undefined) {
    return <PlotTwist />;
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

const ScreenProvider = () => {
  const { serverSession } = useQuizServerContext();

  return (
    <QuizBackgroundProvider value={serverSession?.background}>
      <Screen />
    </QuizBackgroundProvider>
  );
};

export default ScreenProvider;
