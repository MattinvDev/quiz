'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useBem } from '@/shared/hooks/useBem';

import './wait-for-game.scss';

/**
 * The team's phone after joining, until the host starts the first question: a card that confirms the team is in, and
 * the teams that have joined so far (polled, so new ones pop in), the team's own first and in white.
 */
const WaitForGame = () => {
  const { bemClassName, bemClassNames } = useBem('player-wait');
  const t = useTranslations('quiz.waiting');
  const { serverSession, clientSession, clientId } = useQuizClientContext();
  const { data: teams } = useClientSessions(serverSession?.id);
  const ordered = [...(teams ?? [])].sort((a, b) => Number(b.id === clientId) - Number(a.id === clientId));

  return (
    <PlayerLayout
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <div className={bemClassNames('player__card', bemClassName('card'))}>
        <span className={bemClassName('check')}>
          <Check aria-hidden="true" strokeWidth={3} />
        </span>
        {serverSession?.quizTitle && <p className="player__eyebrow">{serverSession.quizTitle}</p>}
        <h1 className={bemClassName('title')}>
          {clientSession?.name ? t('title-team', { team: clientSession.name }) : t('title')}
        </h1>
        <p className={bemClassName('body')}>{t('body')}</p>
        <span className={bemClassName('dots')} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </div>
      {ordered.length > 0 && (
        <section className={bemClassNames('player__card', bemClassName('teams'))} aria-live="polite">
          <h2 className="player__eyebrow">{t('teams-joined', { count: ordered.length })}</h2>
          <ul className={bemClassName('chips')}>
            <AnimatePresence initial={false}>
              {ordered.map((team) => (
                <motion.li
                  key={team.id}
                  layout
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={bemClassNames(bemClassName('chip'), bemClassName('chip', 'own', team.id === clientId))}>
                  {team.name}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </PlayerLayout>
  );
};

export default WaitForGame;
