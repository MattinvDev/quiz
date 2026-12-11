import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import Confetti from '@/features/quiz/components/shared/confetti/confetti';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { standings } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import './podium.scss';

const PODIUM_SONG_VOLUME = 0.5;

/** Left to right as on a real podium: second, first, third. */
const STAGE_ORDER = [2, 1, 3] as const;
const PLACE_KEY = { 1: 'first', 2: 'second', 3: 'third' } as const;

/**
 * The end of the game: the top three by their final score (after the plot twists) on a podium, revealed one place at
 * a time (3rd, 2nd, 1st). Once the winner is out, a line tells what the twists did for them and the other teams follow
 * as chips.
 */
const Podium = () => {
  const { bemClassName, bemClassNames } = useBem('screen-podium');
  const t = useTranslations('quiz.podium');
  const tResults = useTranslations('quiz.team-overview');
  const tScreen = useTranslations('quiz.screen');
  const { clientSessions, serverSession, music } = useQuizServerContext();
  const { data: ending } = useEnding(serverSession?.id, true);
  const revealPositions = serverSession?.revealPositions;
  const winnerShown = Boolean(revealPositions?.first);

  const final = useMemo(() => standings(clientSessions, ending?.totals), [clientSessions, ending?.totals]);
  const twistsPlayed = ending?.twists.filter(({ status }) => status === 'revealed').length ?? 0;
  // The winner's place before the twists, by the scores from the questions alone.
  const placeBefore = useMemo(() => {
    const before = [...(clientSessions ?? [])].sort((a, b) => b.score - a.score);

    return final[0] ? before.findIndex(({ id }) => id === final[0].id) + 1 : 0;
  }, [clientSessions, final]);

  // Wait for the totals, so the podium never shows the order from before the twists.
  if (final.length === 0 || !ending) return null;

  return (
    <ScreenFrame
      label={serverSession?.quizTitle}
      aside={
        twistsPlayed > 0 ? (
          <span className="screen__pill">{t('after-twists', { count: twistsPlayed })}</span>
        ) : undefined
      }>
      {/* The podium song, then the winner's song once first place is out. */}
      <QuizScreenMusic
        key={winnerShown ? 'winner' : 'podium'}
        song={winnerShown ? (music?.ultimateWinner ?? music?.podium) : music?.podium}
        songVolume={PODIUM_SONG_VOLUME}
      />
      <div className={bemClassName()}>
        <h1 className={bemClassName('title')}>{tResults('final-results')}</h1>
        <div className={bemClassName('stage')}>
          {STAGE_ORDER.filter((place) => place <= final.length).map((place) => {
            const team = final[place - 1];
            const revealed = Boolean(revealPositions?.[PLACE_KEY[place]]);

            return (
              <div
                key={place}
                className={bemClassNames(bemClassName('column'), bemClassName('column', PLACE_KEY[place]))}>
                <AnimatePresence mode="wait">
                  {revealed ? (
                    <motion.div
                      key="team"
                      className={bemClassNames('screen__card', bemClassName('team'))}
                      initial={{ opacity: 0, y: 30, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.6, ease: [0.2, 0.95, 0.25, 1] }}>
                      {place === 1 && <Confetti />}
                      {place === 1 && (
                        <span className={bemClassName('trophy')} aria-hidden="true">
                          🏆
                        </span>
                      )}
                      <span className={bemClassName('name')}>{team.name}</span>
                      <span className={bemClassName('score')}>{tScreen('points', { count: team.score })}</span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="mystery"
                      className={bemClassName('mystery')}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}>
                      ?
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className={bemClassName('plinth')}>{place}</div>
              </div>
            );
          })}
        </div>
        {winnerShown && (
          <motion.div
            className={bemClassName('after')}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.5 }}>
            {twistsPlayed > 0 && placeBefore > 0 && (
              <p className={bemClassName('story')}>
                {placeBefore > 1 ? t('climbed', { place: placeBefore }) : t('held-on')}
              </p>
            )}
            {final.length > 3 && (
              <ul className={`screen__chips ${bemClassName('rest')}`}>
                {final.slice(3).map((team, index) => (
                  <li key={team.id} className="screen__chip">
                    <strong>{index + 4}</strong>
                    {team.name}
                    <span className={bemClassName('chip-score')}>{team.score}</span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </div>
    </ScreenFrame>
  );
};

export default Podium;
