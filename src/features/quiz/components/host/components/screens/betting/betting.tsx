'use client';

import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';

/** Between the last two questions: teams bet on the last one, then the host closes the bets and moves on. */
const Betting = () => {
  const { serverSession, clientSessions, questions } = useQuizHostContext();
  const { data: ending } = useEnding(serverSession?.id, true);
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.wager');
  const tTwists = useTranslations('quiz.plot-twists');
  const lastQuestion = questions?.at(-1);
  const maxBet = serverSession?.plotTwists.find(({ key }) => key === 'finalWager')?.points ?? 0;

  const goToLastQuestion = (skip: boolean) => {
    if (!serverSession || !lastQuestion) return;

    mutate({
      id: serverSession.id,
      bettingOpen: false,
      currentQuestion: lastQuestion.id,
      currentQuestionEndTime: null,
      showAnswers: false,
      showRankings: false,
      ...(skip
        ? {
            revealPositions: {
              ...serverSession.revealPositions,
              skippedTwists: [...(serverSession.revealPositions.skippedTwists ?? []), 'finalWager'],
            },
          }
        : {}),
    });
  };

  return (
    <HostShell
      eyebrow={tTwists('name-finalWager')}
      title={t('title')}
      actions={
        <>
          <button
            type="button"
            className="host__go"
            onClick={() => goToLastQuestion(false)}
            disabled={isPending || !lastQuestion}>
            {t('host-close')}
            <ArrowRight aria-hidden="true" />
          </button>
          <button
            type="button"
            className="host__secondary"
            onClick={() => goToLastQuestion(true)}
            disabled={isPending || !lastQuestion}>
            {t('host-skip')}
          </button>
        </>
      }>
      <div className="host__panel">
        <p>{t('body', { max: maxBet })}</p>
        <strong>{t('placed-count', { count: ending?.wagersPlaced ?? 0, total: clientSessions?.length ?? 0 })}</strong>
      </div>
    </HostShell>
  );
};

export default Betting;
