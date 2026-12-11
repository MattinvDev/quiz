'use client';

import { Flag, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import React, { useMemo } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { standings } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import '../podium/podium.scss';
import './game-inactive.scss';

/**
 * The team's phone once the game is over. A known team sees its result again (place, points and the final scores, after
 * the plot twists), so the link still works the next day. A phone without a team for this game gets a card instead.
 */
const GameInactive = () => {
  const { bemClassName, bemClassNames } = useBem('player-ended');
  const { bemClassName: podiumClassName } = useBem('player-podium');
  const t = useTranslations('quiz.inactive');
  const tPodium = useTranslations('quiz.podium');
  const tRankings = useTranslations('quiz.rankings');
  const { serverSession, clientSession, clientId } = useQuizClientContext();
  const known = Boolean(clientSession && serverSession && clientSession.sessionId === serverSession.id);
  // A finished game no longer changes: one fetch each, no polling.
  const { data: teams } = useClientSessions(serverSession?.id, known, false);
  const { data: ending } = useEnding(serverSession?.id, known, false);

  const final = useMemo(() => standings(teams, ending?.totals), [teams, ending?.totals]);
  const own = final.find(({ id }) => id === clientId);
  const place = final.findIndex(({ id }) => id === clientId) + 1;
  const link = (
    <Link href="/" className={bemClassNames('player__button', bemClassName('link'))}>
      {t('join-another')}
    </Link>
  );

  if (!known) {
    const ended = serverSession?.active === false;
    const Icon = ended ? Flag : SearchX;

    return (
      <PlayerLayout title={serverSession?.quizTitle} mainClassName={bemClassName()}>
        <div className={bemClassNames('player__card', bemClassName('card'))}>
          <Icon aria-hidden="true" className={bemClassName('icon')} />
          {ended && serverSession?.quizTitle && <p className="player__eyebrow">{serverSession.quizTitle}</p>}
          <h1 className={bemClassName('title')}>{t(ended ? 'ended-title' : 'not-found-title')}</h1>
          <p className={bemClassName('body')}>{t(ended ? 'ended-body' : 'not-found-body')}</p>
        </div>
        {link}
      </PlayerLayout>
    );
  }

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      mainClassName={bemClassNames(podiumClassName(), bemClassName(null, 'recap'))}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <p className="player__eyebrow">{t('eyebrow', { title: serverSession?.quizTitle ?? '' })}</p>
      {own && final.length > 0 ? (
        <>
          <div className={bemClassNames('player__card', podiumClassName('hero'))}>
            <span className={podiumClassName('place')}>
              {place === 1 ? '🏆' : `#${place}`}
              <small>{tPodium('of-total', { total: final.length })}</small>
            </span>
            <strong className={podiumClassName('finished')}>
              {place === 1 ? tPodium('you-won') : t('your-score', { count: own.score })}
            </strong>
            {place === 1 && <span className={podiumClassName('line')}>{t('your-score', { count: own.score })}</span>}
          </div>
          <p className="player__eyebrow">{t('final-scores')}</p>
          <ol className="player__rows">
            {final.map((team, index) => (
              <li
                key={team.id}
                className={bemClassNames(
                  'player__row',
                  index < 3 && 'player__row--top',
                  team.id === clientId && 'player__row--own',
                )}
                aria-current={team.id === clientId ? 'true' : undefined}>
                <span className="player__badge">{index + 1}</span>
                <span className="player__row-name">{team.name}</span>
                <span className={podiumClassName('score')}>{tRankings('points', { count: team.score })}</span>
              </li>
            ))}
          </ol>
          <p className={podiumClassName('thanks')}>{tPodium('thanks')}</p>
        </>
      ) : (
        <div className={bemClassNames('player__card', bemClassName('card'))}>
          <Flag aria-hidden="true" className={bemClassName('icon')} />
          <h1 className={bemClassName('title')}>{t('ended-title')}</h1>
        </div>
      )}
      {link}
    </PlayerLayout>
  );
};

export default GameInactive;
