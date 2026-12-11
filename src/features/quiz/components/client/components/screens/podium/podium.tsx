'use client';

import { motion } from 'framer-motion';
import { MonitorPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import Confetti from '@/features/quiz/components/shared/confetti/confetti';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { standings } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import './podium.scss';

/**
 * The end of the game on the team's phone. While the host reveals the podium on the big screen it points there; once
 * first place is out it shows the winner, the team's own final place (and what the plot twists did to it), then every
 * team by its final score. The winning team gets a card in the theme's accent with confetti instead.
 */
const Podium = () => {
  const { bemClassName, bemClassNames } = useBem('player-podium');
  const t = useTranslations('quiz.podium');
  const tResults = useTranslations('quiz.team-overview');
  const tRankings = useTranslations('quiz.rankings');
  const { clientSessions, clientId, clientSession, serverSession } = useQuizClientContext();
  const { data: ending } = useEnding(serverSession?.id, true);

  const final = useMemo(() => standings(clientSessions, ending?.totals), [clientSessions, ending?.totals]);
  const before = useMemo(() => [...(clientSessions ?? [])].sort((a, b) => b.score - a.score), [clientSessions]);
  // First place is always revealed last; wait for the totals so the order is the one after the twists.
  const revealed = final.length > 0 && Boolean(ending) && Boolean(serverSession?.revealPositions.first);
  const winner = final[0];
  const place = final.findIndex(({ id }) => id === clientId) + 1;
  const placeBefore = before.findIndex(({ id }) => id === clientId) + 1;
  const moved = placeBefore - place;
  const twistsPlayed = ending?.twists.some(({ status }) => status === 'revealed') ?? false;
  const isWinner = place === 1;
  const isLast = place > 0 && place === final.length && final.length > 1;

  const placeText = !place
    ? t('position-unknown')
    : place <= 3
      ? t(place === 1 ? 'position-first' : place === 2 ? 'position-second' : 'position-third')
      : isLast
        ? t('position-last')
        : t('position-nth', { position: place });
  const quoteKey = !place
    ? 'quote-generic'
    : place === 2
      ? 'quote-second'
      : place === 3
        ? 'quote-third'
        : isLast
          ? 'quote-last'
          : 'quote-mid';

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <p className="player__eyebrow">{tResults('final-results')}</p>
      {revealed && winner ? (
        <>
          {!isWinner && (
            <div className={bemClassNames('player__row', 'player__row--own', bemClassName('winner'))}>
              <span aria-hidden="true">🏆</span>
              <span className="player__row-name">{winner.name}</span>
              <span className={bemClassName('score')}>{tRankings('points', { count: winner.score })}</span>
            </div>
          )}
          <motion.div
            className={bemClassNames('player__card', bemClassName('hero'), bemClassName('hero', 'won', isWinner))}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.2, 0.95, 0.25, 1] }}>
            {isWinner && <Confetti />}
            {place > 0 && (
              <span className={bemClassName('place')}>
                {isWinner ? '🏆' : `#${place}`}
                {!isWinner && <small>{t('of-total', { total: final.length })}</small>}
              </span>
            )}
            <strong className={bemClassName('finished')}>
              {isWinner ? t('you-won') : t('you-finished', { position: placeText })}
            </strong>
            {!isWinner && <span className={bemClassName('line')}>{t(quoteKey)}</span>}
            {twistsPlayed && placeBefore > 0 && (
              <span className={bemClassName('line')}>
                {moved > 0
                  ? t('twists-won-places', { count: moved })
                  : moved < 0
                    ? t('twists-cost-places', { count: -moved })
                    : t('twists-same-place')}
              </span>
            )}
          </motion.div>
          <ol className="player__rows">
            {final.map((team, index) => (
              <motion.li
                key={team.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.3 + index * 0.04 }}
                className={bemClassNames(
                  'player__row',
                  index < 3 && 'player__row--top',
                  team.id === clientId && 'player__row--own',
                )}
                aria-current={team.id === clientId ? 'true' : undefined}>
                <span className="player__badge">{index + 1}</span>
                <span className="player__row-name">{team.name}</span>
                <span className={bemClassName('score')}>{tRankings('points', { count: team.score })}</span>
              </motion.li>
            ))}
          </ol>
          <p className={bemClassName('thanks')}>{t('thanks')}</p>
        </>
      ) : (
        <div className={`player__card ${bemClassName('watch')}`}>
          <MonitorPlay aria-hidden="true" />
          <h1 className={bemClassName('title')}>{serverSession?.quizTitle}</h1>
          <p>{t('look-at-main-screen')}</p>
        </div>
      )}
    </PlayerLayout>
  );
};

export default Podium;
