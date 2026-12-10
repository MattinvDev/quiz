'use client';

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import Teams from '@/features/quiz/components/shared/teams/teams';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

const Podium = () => {
  const { clientSessions, clientId, serverSession } = useQuizClientContext();
  const { revealPositions } = serverSession ?? {};
  const tPodium = useTranslations('quiz.podium');

  const sortedSessions = useMemo(
    () => (clientSessions ? [...clientSessions].sort((a, b) => b.score - a.score) : []),
    [clientSessions],
  );

  const revealClientPodium = useMemo(() => {
    const revealedTeamCount = Math.min(sortedSessions.length, 3);

    if (revealedTeamCount >= 3) {
      return Boolean(revealPositions?.first && revealPositions?.second && revealPositions?.third);
    }

    if (revealedTeamCount === 2) {
      return Boolean(revealPositions?.first && revealPositions?.second);
    }

    if (revealedTeamCount === 1) {
      return Boolean(revealPositions?.first);
    }

    return false;
  }, [revealPositions?.first, revealPositions?.second, revealPositions?.third, sortedSessions.length]);

  const rank = useMemo(() => {
    if (!clientId) return undefined;

    const teamIndex = sortedSessions.findIndex((session) => session.id === clientId);

    return teamIndex >= 0 ? teamIndex + 1 : undefined;
  }, [clientId, sortedSessions]);

  const rankLabel = useMemo(() => {
    if (!rank) return tPodium('position-unknown');
    if (rank === 1) return tPodium('position-first');
    if (rank === 2) return tPodium('position-second');
    if (rank === 3) return tPodium('position-third');
    if (rank === sortedSessions.length && sortedSessions.length > 1) return tPodium('position-last');

    return tPodium('position-nth', { position: rank });
  }, [rank, sortedSessions.length, tPodium]);

  const quoteKey = useMemo(() => {
    if (!rank) return 'quote-generic';
    if (rank === 1) return 'quote-first';
    if (rank === 2) return 'quote-second';
    if (rank === 3) return 'quote-third';
    if (rank === sortedSessions.length && sortedSessions.length > 1) return 'quote-last';

    return 'quote-mid';
  }, [rank, sortedSessions.length]);

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <Container flex centered>
        {!revealClientPodium && (
          <TextBlock title={serverSession?.quizTitle} description={tPodium('look-at-main-screen')} centered />
        )}
        {revealClientPodium && (
          <>
            <TextBlock
              title={tPodium('you-finished', { position: rankLabel })}
              description={tPodium(quoteKey)}
              centered
            />
            <Teams teams={sortedSessions} showRankings highlightId={clientId} />
          </>
        )}
      </Container>
    </QuizPage>
  );
};

export default Podium;
