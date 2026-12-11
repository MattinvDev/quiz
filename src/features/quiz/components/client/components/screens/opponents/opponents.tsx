'use client';

import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { useBem } from '@/shared/hooks/useBem';

import './opponents.scss';

/** Up to two letters for a team's badge: the first letters of its first two words, or of its only word. */
const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? [Array.from(words[0])[0], Array.from(words[1])[0]] : Array.from(words[0] ?? '').slice(0, 2);

  return letters.join('').toUpperCase();
};

/** The teams in the game while the host shows them: the team's own row on top in white, the others below. */
const Opponents = () => {
  const { bemClassName, bemClassNames } = useBem('player-opponents');
  const t = useTranslations('quiz.opponents');
  const { clientSessions, clientId, clientSession, serverSession } = useQuizClientContext();
  const ownTeam = clientSessions?.find(({ id }) => id === clientId);
  const opponents = clientSessions?.filter(({ id }) => id !== clientId) ?? [];
  const teams = ownTeam ? [ownTeam, ...opponents] : opponents;

  return (
    <PlayerLayout
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      {serverSession?.quizTitle && <p className="player__eyebrow">{serverSession.quizTitle}</p>}
      <h1 className={bemClassName('title')}>{t('title')}</h1>
      <p className={bemClassName('count')}>{t('count', { count: opponents.length })}</p>
      <ul className="player__rows">
        {teams.map((team) => {
          const isOwn = team.id === clientId;

          return (
            <motion.li
              key={team.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, layout: { duration: 0.3, ease: 'easeInOut' } }}
              className={bemClassNames('player__row', isOwn && 'player__row--own')}
              aria-current={isOwn ? 'true' : undefined}>
              <span className="player__badge" aria-hidden="true">
                {initials(team.name)}
              </span>
              <span className="player__row-name">{team.name}</span>
              {isOwn && <span className={bemClassName('you')}>{t('you')}</span>}
            </motion.li>
          );
        })}
      </ul>
      <p className={bemClassName('hint')}>{t('hint')}</p>
    </PlayerLayout>
  );
};

export default Opponents;
