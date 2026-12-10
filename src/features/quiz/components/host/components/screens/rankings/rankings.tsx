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

const Rankings = () => {
  const { clientSessions, questions, serverSession, isFinalQuestion } = useQuizHostContext();
  const { currentQuestion } = serverSession ?? {};
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.teams');
  const tPodium = useTranslations('quiz.podium');

  const currentQuestionIndex = questions?.findIndex(({ id: qId }) => qId === currentQuestion) ?? -1;
  const nextQuestion = questions?.[currentQuestionIndex + 1];

  const revealPositions = serverSession?.revealPositions;
  const revealedTeamCount = Math.min(clientSessions?.length ?? 0, 3);
  const revealOrder =
    revealedTeamCount >= 3
      ? (['third', 'second', 'first'] as const)
      : revealedTeamCount === 2
        ? (['second', 'first'] as const)
        : (['first'] as const);
  const nextRevealPosition = revealOrder.find((position) => !revealPositions?.[position]);
  const allBasicRevealed = revealOrder.every((position) => revealPositions?.[position]);

  const continueLabel =
    nextRevealPosition === 'third'
      ? tPodium('reveal-third')
      : nextRevealPosition === 'second'
        ? tPodium('reveal-second')
        : nextRevealPosition === 'first'
          ? tPodium('reveal-first')
          : isFinalQuestion
            ? tPodium('show-speed-podium')
            : t('continue');

  const handleClick = () => {
    if (!serverSession) return;

    if (isFinalQuestion && nextRevealPosition) {
      mutate({
        id: serverSession.id,
        revealPositions: {
          first: revealPositions?.first ?? false,
          second: revealPositions?.second ?? false,
          third: revealPositions?.third ?? false,
          [nextRevealPosition]: true,
        },
      });

      return;
    }

    if (isFinalQuestion && allBasicRevealed) {
      mutate({ id: serverSession.id, showRankings: false });

      return;
    }

    if (!nextQuestion) return;

    mutate({
      id: serverSession.id,
      currentQuestion: nextQuestion.id,
      currentQuestionEndTime: null,
      showAnswers: false,
      showRankings: false,
    });
  };

  return (
    <QuizPage theme={QuizThemeEnum.Red}>
      <Container flex centered>
        <Teams
          title={isFinalQuestion ? tPodium('title') : t('title-with-scores')}
          teams={clientSessions}
          showRankings
        />
        <Button
          variant={Variant.Glass}
          onClick={handleClick}
          disabled={isPending || (!serverSession ? true : isFinalQuestion ? false : !nextQuestion)}>
          {isFinalQuestion ? continueLabel : t('continue')}
        </Button>
      </Container>
    </QuizPage>
  );
};

export default Rankings;
