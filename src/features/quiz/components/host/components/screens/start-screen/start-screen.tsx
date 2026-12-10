'use client';

import { useTranslations } from 'next-intl';
import React from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import Teams from '@/features/quiz/components/shared/teams/teams';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const StartScreen = () => {
  const { clientSessions, questions, serverSession } = useQuizHostContext();
  const { showTeams } = serverSession ?? {};
  const { mutate } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.teams');
  const tQuiz = useTranslations('quiz');
  const tDashboard = useTranslations('dashboard');

  const firstQuestion = questions?.[0]?.id;

  const handleClick = () => {
    if (!serverSession) return;

    if (showTeams) {
      if (!firstQuestion) return;

      mutate({ id: serverSession.id, currentQuestion: firstQuestion, showTeams: false });
    } else {
      mutate({ id: serverSession.id, showTeams: true });
    }
  };

  return (
    <QuizPage theme={QuizThemeEnum.Yellow}>
      <Container flex centered>
        <TextBlock
          title={serverSession?.quizTitle}
          subtitle={`${tQuiz('host')} · ${tDashboard('join-code')}: ${serverSession?.joinCode ?? ''}`}
          description={clientSessions ? undefined : t('no-teams')}
          centered
        />
        <Teams title={t('title')} teams={clientSessions} />
        <Button variant={Variant.Glass} onClick={handleClick} disabled={showTeams ? !firstQuestion : false}>
          {showTeams ? t('start-game') : t('show-teams')}
        </Button>
      </Container>
    </QuizPage>
  );
};

export default StartScreen;
