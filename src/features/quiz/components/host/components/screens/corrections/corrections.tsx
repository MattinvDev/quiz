'use client';

import { Power, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';

import HostConfirm from '@/features/quiz/components/host/components/host-shell/host-confirm';
import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import {
  getCorrectedClientSessions,
  getSpeedCorrections,
  SPEED_CORRECTION_BONUS,
} from '@/features/quiz/utils/speed-corrections';
import { RevealPositions } from '@/types/quiz';

import './corrections.scss';

/** "But wait!": the speed bonus and penalty, the ultimate winner, and ending the game. */
const Corrections = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  const { mutate, isPending } = useQuizServerUpdateSession();
  const [confirm, setConfirm] = useState<'apply' | 'end'>();
  const t = useTranslations('quiz.corrections');
  const revealPositions = serverSession?.revealPositions;

  const corrections = useMemo(() => getSpeedCorrections(clientSessions), [clientSessions]);
  const corrected = useMemo(() => getCorrectedClientSessions(clientSessions), [clientSessions]);
  const correctedScore = useMemo(() => new Map(corrected.map(({ id, score }) => [id, score])), [corrected]);
  const slowest = corrections.find((correction) => correction.scoreDelta < 0);
  const fastest = corrections.find((correction) => correction.scoreDelta > 0);

  const reveal = (patch: Partial<RevealPositions>, onSuccess?: () => void) => {
    if (!serverSession) return;

    // Only the reveal flags are stored, so every screen follows; the corrected scores are derived, never saved.
    mutate(
      {
        id: serverSession.id,
        revealPositions: {
          ...revealPositions,
          first: revealPositions?.first ?? false,
          second: revealPositions?.second ?? false,
          third: revealPositions?.third ?? false,
          ...patch,
        },
      },
      { onSuccess },
    );
  };

  const canApply = corrections.length > 0 && revealPositions?.correction !== true;
  const canShowWinner = revealPositions?.correction === true && revealPositions?.ultimateWinner !== true;

  return (
    <HostShell
      eyebrow={t('affected-players')}
      title={t('title')}
      actions={
        <>
          {canApply && (
            <button type="button" className="host__go" onClick={() => setConfirm('apply')} disabled={isPending}>
              {t('apply-corrections')}
            </button>
          )}
          {!canApply && revealPositions?.ultimateWinner !== true && (
            <button
              type="button"
              className="host__go"
              onClick={() => reveal({ ultimateWinner: true })}
              disabled={isPending || !canShowWinner}>
              <Trophy aria-hidden="true" />
              {t('show-ultimate-winner')}
            </button>
          )}
          <button type="button" className="host__danger" onClick={() => setConfirm('end')} disabled={isPending}>
            <Power aria-hidden="true" />
            {t('end-game')}
          </button>
        </>
      }>
      <div className="host-corrections">
        {slowest && (
          <p className="host__panel">
            🐌 {t('slowest-loses')}: <strong>{slowest.name}</strong> (−{SPEED_CORRECTION_BONUS})
          </p>
        )}
        {fastest && (
          <p className="host__panel">
            🏎️ {t('fastest-gains')}: <strong>{fastest.name}</strong> (+{SPEED_CORRECTION_BONUS})
          </p>
        )}
      </div>
      {revealPositions?.ultimateWinner && corrected.length > 0 && (
        <p className="host__panel host-corrections__winner">
          🏆 {t('ultimate-winner-is')}: <strong>{[...corrected].sort((x, y) => y.score - x.score)[0].name}</strong>
        </p>
      )}
      <RankingList teams={clientSessions ?? []} scoreOf={(team) => correctedScore.get(team.id) ?? team.score} />
      <HostConfirm
        open={confirm === 'apply'}
        title={t('confirm-title')}
        confirmLabel={t('confirm')}
        pending={isPending}
        onConfirm={() => reveal({ correction: true }, () => setConfirm(undefined))}
        onClose={() => setConfirm(undefined)}>
        {t('confirm-description')}
      </HostConfirm>
      <HostConfirm
        open={confirm === 'end'}
        title={t('end-game-title')}
        confirmLabel={t('confirm-end-game')}
        danger
        pending={isPending}
        onConfirm={() =>
          serverSession && mutate({ id: serverSession.id, active: false }, { onSuccess: () => setConfirm(undefined) })
        }
        onClose={() => setConfirm(undefined)}>
        {t('end-game-description')}
      </HostConfirm>
    </HostShell>
  );
};

export default Corrections;
