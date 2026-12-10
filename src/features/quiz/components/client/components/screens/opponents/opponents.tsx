'use client';

import { useTranslations } from 'next-intl';
import React from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import Teams from '@/features/quiz/components/shared/teams/teams';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const Opponents = () => {
  const { clientSessions, clientId, serverSession } = useQuizClientContext();
  const t = useTranslations('quiz.opponents');

  return (
    <QuizPage theme={QuizThemeEnum.Yellow}>
      <Container flex centered>
        <TextBlock title={serverSession?.quizTitle} />
        <Teams title={t('title')} teams={clientSessions?.filter(({ id }) => id !== clientId)} />
      </Container>
    </QuizPage>
  );
};

export default Opponents;
