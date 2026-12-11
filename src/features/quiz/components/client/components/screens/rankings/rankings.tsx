'use client';

import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { teamPlaces } from '@/features/quiz/utils/team-places';
import { useBem } from '@/shared/hooks/useBem';

import './rankings.scss';

/** The ranking on the team's phone: every team by score, the team's own row in the theme's accent, and how far each moved. */
const Rankings = () => {
  const { bemClassName, bemClassNames } = useBem('player-ranking');
  const t = useTranslations('quiz.rankings');
  const { clientSessions, clientId, clientSession, serverSession, questions } = useQuizClientContext();
  const currentQuestion = serverSession?.currentQuestion;
  // After the first question everyone moved from a shared first place, so movement only means something later.
  const showMovement = (currentQuestion ?? 0) > 1;

  const rows = useMemo(() => {
    if (!clientSessions) return [];

    const places = teamPlaces(clientSessions, (team) => team.score);
    const previousPlaces = teamPlaces(clientSessions, (team) => team.previousScore);

    return [...clientSessions]
      .sort((a, b) => b.score - a.score)
      .map((team) => {
        const place = places.get(team.id) ?? 0;

        return { team, place, movement: (previousPlaces.get(team.id) ?? place) - place };
      });
  }, [clientSessions]);

  const renderMovement = (movement: number) => {
    const direction = movement > 0 ? 'up' : movement < 0 ? 'down' : 'same';
    const Icon = movement > 0 ? ArrowUp : movement < 0 ? ArrowDown : Minus;

    return (
      <span
        className={bemClassNames(bemClassName('movement'), bemClassName('movement', direction))}
        aria-label={t(`moved-${direction}`, { count: Math.abs(movement) })}>
        <Icon aria-hidden="true" />
        {movement !== 0 && Math.abs(movement)}
      </span>
    );
  };

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      {currentQuestion != undefined && questions?.length ? (
        <p className="player__eyebrow">{t('after-question', { number: currentQuestion, total: questions.length })}</p>
      ) : null}
      <h1 className={bemClassName('title')}>{t('title')}</h1>
      {rows.length > 0 ? (
        <ol className="player__rows">
          {rows.map(({ team, place, movement }) => (
            <motion.li
              key={team.id}
              layout
              transition={{ layout: { duration: 0.4, ease: 'easeInOut' } }}
              className={bemClassNames(
                'player__row',
                place <= 3 && 'player__row--top',
                team.id === clientId && 'player__row--own',
              )}
              aria-current={team.id === clientId ? 'true' : undefined}>
              <span className="player__badge">{place}</span>
              <span className="player__row-name">{team.name}</span>
              <span className={bemClassName('score')}>{t('points', { count: team.score })}</span>
              {showMovement && renderMovement(movement)}
            </motion.li>
          ))}
        </ol>
      ) : (
        <p className={bemClassName('empty')}>{t('no-teams')}</p>
      )}
    </PlayerLayout>
  );
};

export default Rankings;
