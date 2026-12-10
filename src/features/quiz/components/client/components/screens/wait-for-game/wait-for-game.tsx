import { useTranslations } from 'next-intl';
import React from 'react';

import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';
import TextBlock from '@components/text-block/text-block';

import './wait-for-game.scss';

const WaitForGame = () => {
  const { bemClassName } = useBem('wait-for-game');
  const t = useTranslations('quiz');
  const { serverSession } = useQuizClientContext();

  return (
    <QuizPage className={bemClassName()}>
      <TextBlock title={serverSession?.quizTitle} />
      <TextBlock subtitle={t('waiting-for-game')} />
    </QuizPage>
  );
};

export default WaitForGame;
