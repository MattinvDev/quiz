'use client';

import { ArrowRight, Power, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

import HostConfirm from '@/features/quiz/components/host/components/host-shell/host-confirm';
import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { hasFinalWager, standings } from '@/features/quiz/utils/ending';

/**
 * The ranking between questions; after the last question (and the plot twists) the podium reveal with the final
 * scores (3rd, 2nd, 1st), and then ending the game.
 */
const Rankings = () => {
  const { clientSessions, questions, serverSession, isFinalQuestion } = useQuizHostContext();
  const { currentQuestion } = serverSession ?? {};
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.teams');
  const tWager = useTranslations('quiz.wager');
  const tPodium = useTranslations('quiz.podium');
  const tPanel = useTranslations('quiz.host-panel');
  const tTwists = useTranslations('quiz.plot-twists');
  const [confirmEnd, setConfirmEnd] = useState(false);
  // The podium ranks by the scores after the plot twists.
  const { data: ending } = useEnding(serverSession?.id, isFinalQuestion);
  const teams = isFinalQuestion ? standings(clientSessions, ending?.totals) : (clientSessions ?? []);

  const currentQuestionIndex = questions?.findIndex(({ id: qId }) => qId === currentQuestion) ?? -1;
  const nextQuestion = questions?.[currentQuestionIndex + 1];
  const opensBetting = hasFinalWager(serverSession) && currentQuestionIndex + 2 === questions?.length;

  const revealPositions = serverSession?.revealPositions;
  const revealedTeamCount = Math.min(teams.length, 3);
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
          : t('continue');

  const handleClick = () => {
    if (!serverSession) return;

    if (isFinalQuestion && nextRevealPosition) {
      mutate({
        id: serverSession.id,
        // Keep the rest (a skipped final wager) when revealing a place.
        revealPositions: {
          ...revealPositions,
          first: revealPositions?.first ?? false,
          second: revealPositions?.second ?? false,
          third: revealPositions?.third ?? false,
          [nextRevealPosition]: true,
        },
      });

      return;
    }

    if (isFinalQuestion && allBasicRevealed) {
      setConfirmEnd(true);

      return;
    }

    if (!nextQuestion) return;

    if (opensBetting) {
      mutate({ id: serverSession.id, bettingOpen: true, showRankings: false });

      return;
    }

    mutate({
      id: serverSession.id,
      currentQuestion: nextQuestion.id,
      currentQuestionEndTime: null,
      showAnswers: false,
      showRankings: false,
    });
  };

  const Icon = isFinalQuestion ? (allBasicRevealed ? Power : Trophy) : ArrowRight;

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
          {isFinalQuestion
            ? allBasicRevealed
              ? tTwists('end-game')
              : continueLabel
            : opensBetting
              ? tWager('host-open')
              : tPanel('next-question-number', { number: nextQuestion?.id ?? 0 })}
          <Icon aria-hidden="true" />
        </button>
      }>
      <RankingList teams={teams} />
      <HostConfirm
        open={confirmEnd}
        title={tTwists('end-game-title')}
        confirmLabel={tTwists('confirm-end-game')}
        danger
        pending={isPending}
        onConfirm={() =>
          serverSession && mutate({ id: serverSession.id, active: false }, { onSuccess: () => setConfirmEnd(false) })
        }
        onClose={() => setConfirmEnd(false)}>
        {tTwists('end-game-description')}
      </HostConfirm>
    </HostShell>
  );
};

export default Rankings;
