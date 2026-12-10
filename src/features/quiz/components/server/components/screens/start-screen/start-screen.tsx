import React from 'react';

import QrCode from '@/features/quiz/components/server/components/qr-code/qr-code';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';
import TextBlock from '@components/text-block/text-block';

import './start-screen.scss';

const StartScreen = () => {
  const { bemClassName } = useBem('wait-for-game');
  const { serverSession } = useQuizServerContext();

  return (
    <QuizPage className={bemClassName()}>
      <TextBlock title={serverSession?.quizTitle} />
      <QrCode />
    </QuizPage>
  );
};

export default StartScreen;
