'use client';

import { LayoutDashboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import React from 'react';

import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { getCorrectedClientSessions } from '@/features/quiz/utils/speed-corrections';

/** The game has ended: the final scores and the way back to the dashboard. */
const GameOver = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  // The speed corrections are never stored; once shown, they are part of the final score.
  const teams = serverSession?.revealPositions?.correction
    ? getCorrectedClientSessions(clientSessions)
    : clientSessions;
  const t = useTranslations('quiz.host-panel');

  return (
    <HostShell
      eyebrow={t('view-ended')}
      title={t('ended-title')}
      actions={
        <Link href="/dashboard/games" className="host__go">
          <LayoutDashboard aria-hidden="true" />
          {t('to-dashboard')}
        </Link>
      }>
      <RankingList teams={teams ?? []} />
    </HostShell>
  );
};

export default GameOver;
