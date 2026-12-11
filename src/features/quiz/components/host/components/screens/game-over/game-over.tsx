'use client';

import { LayoutDashboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import React from 'react';

import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { standings } from '@/features/quiz/utils/ending';

/** The game has ended: the final scores and the way back to the dashboard. */
const GameOver = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  // Final scores: every plot twist that was revealed before the game ended counts.
  const { data: ending } = useEnding(serverSession?.id, true);
  const teams = standings(clientSessions, ending?.totals);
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
      <RankingList teams={teams} />
    </HostShell>
  );
};

export default GameOver;
