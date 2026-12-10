'use client';

import { ArrowRight, Flag, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';

/** The ranking between questions; after the last question, the podium reveal (3rd, 2nd, 1st). */
const Rankings = () => {
  const { clientSessions, questions, serverSession, isFinalQuestion } = useQuizHostContext();
  const { currentQuestion } = serverSession ?? {};
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.teams');
  const tPodium = useTranslations('quiz.podium');
  const tPanel = useTranslations('quiz.host-panel');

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

  const Icon = isFinalQuestion ? (allBasicRevealed ? Flag : Trophy) : ArrowRight;

  return (
    <HostShell
      eyebrow={isFinalQuestion ? tPanel('view-podium') : tPanel('view-ranking')}
      title={isFinalQuestion ? tPodium('title') : t('title-with-scores')}
      actions={
        <button
          type="button"
          className="host__go"
          onClick={handleClick}
          disabled={isPending || !serverSession || (!isFinalQuestion && !nextQuestion)}>
          {isFinalQuestion ? continueLabel : tPanel('next-question-number', { number: nextQuestion?.id ?? 0 })}
          <Icon aria-hidden="true" />
        </button>
      }>
      <RankingList teams={clientSessions ?? []} />
    </HostShell>
  );
};

export default Rankings;
