'use client';

import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { usePlaceWager, useTeamChoices } from '@/features/quiz/hooks/use-ending';
import { TWIST_EMOJI } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import './betting.scss';

/** Between the last two questions: the team bets 0 up to the maximum on the last question. */
const Betting = () => {
  const { bemClassName, bemClassNames } = useBem('player-betting');
  const t = useTranslations('quiz.wager');
  const { serverSession, clientSession, clientId } = useQuizClientContext();
  const { data: choices } = useTeamChoices(serverSession?.id, clientId, true);
  const place = usePlaceWager();
  const [picked, setPicked] = useState<number>();
  const maxBet = serverSession?.plotTwists.find(({ key }) => key === 'finalWager')?.points ?? 0;
  const placed = place.isSuccess ? place.variables.amount : (choices?.wager ?? undefined);
  const selected = picked ?? placed ?? 0;

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <span className={bemClassName('emoji')} aria-hidden="true">
        {TWIST_EMOJI.finalWager}
      </span>
      <h1 className={bemClassName('title')}>{t('title')}</h1>
      <p className={bemClassName('body')}>{t('body', { max: maxBet })}</p>
      <fieldset className={bemClassName('amounts')}>
        <legend className="sr-only">{t('title')}</legend>
        {Array.from({ length: maxBet + 1 }, (_, amount) => (
          <label
            key={amount}
            className={bemClassNames(bemClassName('amount'), bemClassName('amount', 'selected', amount === selected))}>
            <input
              type="radio"
              className="sr-only"
              name="wager"
              value={amount}
              checked={amount === selected}
              onChange={() => setPicked(amount)}
            />
            {amount}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="player__button"
        disabled={place.isPending || !clientId || !serverSession || selected === placed}
        onClick={() =>
          serverSession && clientId && place.mutate({ gameId: serverSession.id, clientId, amount: selected })
        }>
        {t('place')}
      </button>
      {placed !== undefined && (
        <div className={`player__card ${bemClassName('placed')}`}>
          <strong>{t('placed', { count: placed })}</strong>
          <span>{t('change')}</span>
        </div>
      )}
      {place.isError && <p className="player__error">{place.error.message}</p>}
    </PlayerLayout>
  );
};

export default Betting;
