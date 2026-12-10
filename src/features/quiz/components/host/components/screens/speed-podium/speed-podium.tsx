'use client';

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const SpeedPodium = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  const { mutate, isPending } = useQuizServerUpdateSession();

  const t = useTranslations('quiz.speed-podium');

  const revealPositions = serverSession?.revealPositions;

  const slowest = useMemo(() => {
    // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
    // falsy/unstarted sessions and shouldn't be part of the speed ranking.
    const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

    if (!validSessions || validSessions.length === 0) return undefined;

    return [...validSessions].sort((a, b) => b.totalSecondsUsed - a.totalSecondsUsed)[0];
  }, [clientSessions]);

  const fastest = useMemo(() => {
    // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
    // falsy/unstarted sessions and shouldn't be part of the speed ranking.
    const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

    if (!validSessions || validSessions.length === 0) return undefined;

    return [...validSessions].sort((a, b) => a.totalSecondsUsed - b.totalSecondsUsed)[0];
  }, [clientSessions]);

  const handleRevealSlowest = () => {
    if (!serverSession) return;

    mutate({
      id: serverSession.id,
      revealPositions: {
        ...revealPositions,
        first: revealPositions?.first ?? false,
        second: revealPositions?.second ?? false,
        third: revealPositions?.third ?? false,
        slowest: true,
      },
    });
  };

  const handleRevealFastest = () => {
    if (!serverSession) return;

    mutate({
      id: serverSession.id,
      revealPositions: {
        ...revealPositions,
        first: revealPositions?.first ?? false,
        second: revealPositions?.second ?? false,
        third: revealPositions?.third ?? false,
        fastest: true,
      },
    });
  };

  const handleShowCorrections = () => {
    if (!serverSession) return;

    mutate({
      id: serverSession.id,
      revealPositions: {
        ...revealPositions,
        first: revealPositions?.first ?? false,
        second: revealPositions?.second ?? false,
        third: revealPositions?.third ?? false,
        correction: true,
      },
    });
  };

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <Container flex centered>
        <TextBlock title={t('title')} />
        {slowest && <TextBlock description={`🐌 ${t('slowest')}: ${slowest.name} (${slowest.totalSecondsUsed}s)`} />}
        {fastest && <TextBlock description={`🏎️ ${t('fastest')}: ${fastest.name} (${fastest.totalSecondsUsed}s)`} />}
        <Button
          variant={Variant.Glass}
          onClick={handleRevealSlowest}
          disabled={isPending || !serverSession || revealPositions?.slowest === true}>
          {t('reveal-slowest')}
        </Button>
        <Button
          variant={Variant.Glass}
          onClick={handleRevealFastest}
          disabled={isPending || !serverSession || revealPositions?.fastest === true}>
          {t('reveal-fastest')}
        </Button>
        <Button
          variant={Variant.Glass}
          onClick={handleShowCorrections}
          disabled={
            isPending ||
            !serverSession ||
            revealPositions?.correction === true ||
            !revealPositions?.fastest ||
            !revealPositions?.slowest
          }>
          {t('show-corrections')}
        </Button>
      </Container>
    </QuizPage>
  );
};

export default SpeedPodium;
