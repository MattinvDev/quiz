'use client';

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { RevealPositions } from '@/types/quiz';

import './speed-podium.scss';

/** After the podium: reveal the slowest and the fastest team, then go to the score corrections. */
const SpeedPodium = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  const { mutate, isPending } = useQuizServerUpdateSession();
  const t = useTranslations('quiz.speed-podium');
  const tPanel = useTranslations('quiz.host-panel');
  const revealPositions = serverSession?.revealPositions;

  const [slowest, fastest] = useMemo(() => {
    // Teams without a genuine totalSecondsUsed never answered and are left out of the speed ranking.
    const timed = (clientSessions ?? []).filter((session) => !!session.totalSecondsUsed);
    const sorted = [...timed].sort((a, b) => a.totalSecondsUsed - b.totalSecondsUsed);

    return [sorted.at(-1), sorted[0]];
  }, [clientSessions]);

  const reveal = (patch: Partial<RevealPositions>) => {
    if (!serverSession) return;

    mutate({
      id: serverSession.id,
      revealPositions: {
        ...revealPositions,
        first: revealPositions?.first ?? false,
        second: revealPositions?.second ?? false,
        third: revealPositions?.third ?? false,
        ...patch,
      },
    });
  };

  const next = !revealPositions?.slowest
    ? { label: t('reveal-slowest'), patch: { slowest: true } }
    : !revealPositions?.fastest
      ? { label: t('reveal-fastest'), patch: { fastest: true } }
      : { label: t('show-corrections'), patch: { correction: true } };

  const card = (emoji: string, label: string, team: typeof slowest, shown?: boolean) => (
    <div className={`host__panel host-speed__card${shown ? ' host-speed__card--shown' : ''}`}>
      <span className="host-speed__emoji" aria-hidden="true">
        {emoji}
      </span>
      <span className="host__panel-title">{label}</span>
      <strong>{team ? `${team.name} · ${team.totalSecondsUsed}s` : '—'}</strong>
      <span className="host__muted">{shown ? tPanel('on-screen-now') : tPanel('not-revealed')}</span>
    </div>
  );

  return (
    <HostShell
      eyebrow={tPanel('view-speed')}
      title={t('title')}
      actions={
        <button
          type="button"
          className="host__go"
          onClick={() => reveal(next.patch)}
          disabled={isPending || !serverSession}>
          {next.label}
        </button>
      }>
      <div className="host-speed">
        {card('🐌', t('slowest'), slowest, revealPositions?.slowest)}
        {card('🏎️', t('fastest'), fastest, revealPositions?.fastest)}
      </div>
    </HostShell>
  );
};

export default SpeedPodium;
