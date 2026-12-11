'use client';

import { AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';

import Betting from '@/features/quiz/components/client/components/screens/betting/betting';
import GameInactive from '@/features/quiz/components/client/components/screens/game-inactive/game-inactive';
import Opponents from '@/features/quiz/components/client/components/screens/opponents/opponents';
import PlotTwist from '@/features/quiz/components/client/components/screens/plot-twist/plot-twist';
import Podium from '@/features/quiz/components/client/components/screens/podium/podium';
import Question from '@/features/quiz/components/client/components/screens/question/question';
import Rankings from '@/features/quiz/components/client/components/screens/rankings/rankings';
import WaitForGame from '@/features/quiz/components/client/components/screens/wait-for-game/wait-for-game';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { QuizBackgroundProvider } from '@/features/quiz/components/shared/main/quiz-page/quiz-background';
import useConfirmLeaveQuiz from '@/features/quiz/hooks/use-confirm-leave-quiz';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import DetailModal from '@components/detail-modal/detail-modal';
import TextBlock from '@components/text-block/text-block';

import './screen-provider.scss';

const ScreenProvider = () => {
  const { serverSession, isFinalQuestion, clientSession } = useQuizClientContext();
  const { id, currentQuestion, showTeams, showRankings, active, revealPositions, bettingOpen } = serverSession ?? {};
  const { sessionId } = clientSession ?? {};
  const { isConfirmOpen, cancelLeave, confirmLeave } = useConfirmLeaveQuiz();
  const t = useTranslations('quiz.leave-quiz');

  const renderScreen = () => {
    // `null`: the team does not exist or this browser has no token for it.
    if (clientSession === null || active === false || (serverSession && sessionId !== id)) {
      return <GameInactive />;
    }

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
      return <Rankings />;
    }

    if (showTeams) {
      return <Opponents />;
    }

    if (currentQuestion != undefined) {
      return <Question questionId={currentQuestion} />;
    }

    if (currentQuestion == undefined) {
      return <WaitForGame />;
    }

    return null;
  };

  return (
    <QuizBackgroundProvider value={serverSession?.background}>
      {renderScreen()}
      <AnimatePresence>
        {isConfirmOpen && (
          <DetailModal small onClose={cancelLeave} className="quiz-confirm-modal">
            <TextBlock title={t('title')} description={t('description')} />
            <div className="quiz-confirm-modal__actions">
              <Button variant={Variant.Glass} onClick={cancelLeave}>
                {t('cancel')}
              </Button>
              <Button variant={Variant.Glass} onClick={confirmLeave}>
                {t('confirm')}
              </Button>
            </div>
          </DetailModal>
        )}
      </AnimatePresence>
    </QuizBackgroundProvider>
  );
};

export default ScreenProvider;
