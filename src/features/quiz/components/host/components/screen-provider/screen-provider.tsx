'use client';

import React from 'react';

import Betting from '@/features/quiz/components/host/components/screens/betting/betting';
import GameOver from '@/features/quiz/components/host/components/screens/game-over/game-over';
import PlotTwist from '@/features/quiz/components/host/components/screens/plot-twist/plot-twist';
import Question from '@/features/quiz/components/host/components/screens/question/question';
import Rankings from '@/features/quiz/components/host/components/screens/rankings/rankings';
import StartScreen from '@/features/quiz/components/host/components/screens/start-screen/start-screen';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';

const ScreenProvider = () => {
  const { serverSession, isFinalQuestion } = useQuizHostContext();
  const { currentQuestion, showRankings, revealPositions, bettingOpen } = serverSession ?? {};

  if (serverSession?.active === false) {
    return <GameOver />;
  }

  if (bettingOpen) {
    return <Betting />;
  }

  if (showRankings) {
    return <Rankings />;
  }

  // The plot twists, one screen that steps through them (the podium after them is `Rankings`).
  if (isFinalQuestion && revealPositions?.twist !== undefined) {
    return <PlotTwist />;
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
