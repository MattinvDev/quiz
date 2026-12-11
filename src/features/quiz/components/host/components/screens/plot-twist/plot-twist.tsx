'use client';

import { ArrowRight, Eye, Power, SkipForward, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

import HostConfirm from '@/features/quiz/components/host/components/host-shell/host-confirm';
import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import RankingList from '@/features/quiz/components/host/components/screens/shared/ranking-list';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import useTwistText from '@/features/quiz/hooks/use-twist-text';
import { endingSteps, getTwistStage, standings, TWIST_EMOJI, withNames } from '@/features/quiz/utils/ending';
import type { UpdateSessionPayload } from '@/types/quiz';

import './plot-twist.scss';

/**
 * After the last question: each plot twist (announce, then reveal, or skip), then on to the podium with the final
 * scores. The host sees each twist's result before it is revealed, so they can tell the story.
 */
const PlotTwist = () => {
  const { clientSessions, serverSession } = useQuizHostContext();
  const { data: ending } = useEnding(serverSession?.id, true);
  const { mutate, isPending } = useQuizServerUpdateSession();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const t = useTranslations('quiz.plot-twists');
  const tPanel = useTranslations('quiz.host-panel');
  const text = useTwistText();
  const stage = getTwistStage(serverSession);

  if (!stage || !serverSession) return null;

  const steps = endingSteps(serverSession);
  const outcome = ending?.twists[stage.index];
  const effects = withNames(outcome?.effects, clientSessions);
  const ranked = standings(clientSessions, ending?.totals);
  const lastStep = stage.number === stage.total;

  const go = (step: Omit<UpdateSessionPayload, 'id'>) => mutate({ id: serverSession.id, ...step });

  const actions = (
    <>
      {stage.revealed ? (
        <button type="button" className="host__go" onClick={() => go(steps.next())} disabled={isPending}>
          {lastStep ? <Trophy aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
          {lastStep ? t('show-podium') : t('next')}
        </button>
      ) : (
        <>
          <button type="button" className="host__go" onClick={() => go(steps.reveal())} disabled={isPending}>
            <Eye aria-hidden="true" />
            {stage.twist.key === 'sabotage' ? t('reveal-votes') : t('reveal')}
          </button>
          <button
            type="button"
            className="host__secondary"
            onClick={() => go(steps.skip(stage.twist.key))}
            disabled={isPending}>
            <SkipForward aria-hidden="true" />
            {t('skip')}
          </button>
        </>
      )}
      <button type="button" className="host__danger" onClick={() => setConfirmEnd(true)} disabled={isPending}>
        <Power aria-hidden="true" />
        {t('end-game')}
      </button>
    </>
  );

  return (
    <HostShell
      eyebrow={t('eyebrow', { number: stage.number, total: stage.total })}
      title={`${TWIST_EMOJI[stage.twist.key]} ${text.name(stage.twist.key)}`}
      actions={actions}>
      <section className="host__panel host-twist">
        <p>{text.body(stage.twist)}</p>
        {stage.twist.key === 'sabotage' && !stage.revealed && (
          <strong>{t('votes-cast', { count: ending?.votesCast ?? 0, total: clientSessions?.length ?? 0 })}</strong>
        )}
        {outcome?.questionNumber !== undefined && (
          <span className="host__muted">{t('question-number', { number: outcome.questionNumber })}</span>
        )}
        <h2 className="host__panel-title">{stage.revealed ? tPanel('on-screen-now') : t('preview')}</h2>
        {effects.length === 0 ? (
          <p className="host__muted">{t('nobody')}</p>
        ) : (
          <ul className="host-twist__effects">
            {effects.map((effect) => (
              <li key={`${effect.teamId}-${effect.delta}`} className="host-twist__effect">
                <span className="host-twist__name">{effect.name}</span>
                <span className="host__muted">{text.detail(stage.twist.key, effect)}</span>
                <span className={`host-twist__delta host-twist__delta--${effect.delta > 0 ? 'up' : 'down'}`}>
                  {effect.delta > 0 ? `+${effect.delta}` : `−${Math.abs(effect.delta)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <h2 className="host__panel-title">{t('standings')}</h2>
      <RankingList teams={ranked} />
      <HostConfirm
        open={confirmEnd}
        title={t('end-game-title')}
        confirmLabel={t('confirm-end-game')}
        danger
        pending={isPending}
        onConfirm={() => mutate({ id: serverSession.id, active: false }, { onSuccess: () => setConfirmEnd(false) })}
        onClose={() => setConfirmEnd(false)}>
        {t('end-game-description')}
      </HostConfirm>
    </HostShell>
  );
};

export default PlotTwist;
