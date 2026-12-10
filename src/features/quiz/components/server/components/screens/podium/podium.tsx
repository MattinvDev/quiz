import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './podium.scss';

const PODIUM_SONG_FILE_PATH = QUIZ_MUSIC.podium;
const PODIUM_SONG_VOLUME = 0.5;

const confettiPieces = [
  { left: 12, delay: '0s', duration: '2.1s', color: 'var(--quiz-red-600)' },
  { left: 24, delay: '0.15s', duration: '2.35s', color: 'var(--orange)' },
  { left: 36, delay: '0.25s', duration: '2s', color: 'var(--blue)' },
  { left: 48, delay: '0.1s', duration: '2.25s', color: 'var(--brown-600)' },
  { left: 60, delay: '0.18s', duration: '2.15s', color: 'var(--yellow)' },
  { left: 72, delay: '0.3s', duration: '2.4s', color: 'var(--quiz-red-600)' },
  { left: 84, delay: '0.12s', duration: '2.05s', color: 'var(--blue)' },
] as const;

const Podium = () => {
  const { bemClassName, bemClassNames } = useBem('podium');
  const t = useTranslations('quiz.team-overview');
  const { clientSessions, serverSession } = useQuizServerContext();
  const { revealPositions } = serverSession ?? {};

  const sortedSessions = useMemo(
    () => (clientSessions ? [...clientSessions].sort((a, b) => b.score - a.score) : []),
    [clientSessions],
  );

  const podiumTeams = useMemo(() => [...sortedSessions].slice(0, 3).reverse(), [sortedSessions]);

  if (podiumTeams.length === 0) {
    return null;
  }

  return (
    <QuizPage theme={QuizThemeEnum.Purple} className={'podium--animating'}>
      <QuizScreenMusic songFilePath={PODIUM_SONG_FILE_PATH} songVolume={PODIUM_SONG_VOLUME} />
      <Container flex centered>
        <div className={bemClassName('title')}>
          <TextBlock title={t('final-results')} />
        </div>
        <motion.div className={bemClassName()} layout transition={{ layout: { duration: 0.2, ease: 'easeInOut' } }}>
          <div className={bemClassName('content')}>
            <AnimatePresence initial={false}>
              {podiumTeams.map((team, index) => {
                const rank = podiumTeams.length - index;
                const isRevealed =
                  rank === 1 ? revealPositions?.first : rank === 2 ? revealPositions?.second : revealPositions?.third;

                if (!isRevealed) {
                  return null;
                }

                const isWinner = rank === 1;
                const placeModifier = rank === 1 ? 'first' : rank === 2 ? 'second' : 'third';
                const medalModifier = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
                const entryDelay = (podiumTeams.length - rank) * 0.32;

                return (
                  <motion.article
                    key={team.id}
                    className={bemClassNames(bemClassName('card'), bemClassName('card', placeModifier))}
                    initial={{ opacity: 0, scale: 0.82, rotate: -3 }}
                    animate={{
                      opacity: 1,
                      scale: rank === 1 ? 1.06 : rank === 2 ? 1.03 : 1,
                      rotate: 0,
                      y: [0, isWinner ? -8 : -5, 0],
                    }}
                    transition={{
                      opacity: { delay: entryDelay, duration: 0.62, ease: [0.2, 0.95, 0.25, 1] },
                      scale: { delay: entryDelay, duration: 0.62, ease: [0.2, 0.95, 0.25, 1] },
                      rotate: { delay: entryDelay, duration: 0.62, ease: [0.2, 0.95, 0.25, 1] },
                      y: {
                        delay: entryDelay + 0.65,
                        duration: 2.2 + rank * 0.35,
                        ease: 'easeInOut',
                        repeat: Infinity,
                      },
                    }}>
                    {isWinner && (
                      <span className={bemClassName('confetti')} aria-hidden="true">
                        {confettiPieces.map(({ left, delay, duration, color }, confettiIndex) => (
                          <span
                            key={`${team.id}-confetti-${confettiIndex}`}
                            className={bemClassName('confetti-piece')}
                            style={{
                              left: `${left}%`,
                              animationDelay: delay,
                              animationDuration: duration,
                              backgroundColor: color,
                            }}
                          />
                        ))}
                      </span>
                    )}
                    <motion.div
                      className={bemClassName('card-content')}
                      animate={isWinner ? { rotate: [0, -1.2, 1.2, -0.8, 0.8, 0] } : undefined}
                      transition={
                        isWinner
                          ? {
                              delay: entryDelay + 0.7,
                              duration: 1.35,
                              ease: 'easeInOut',
                              repeat: Infinity,
                              repeatDelay: 1.15,
                            }
                          : undefined
                      }>
                      <span className={bemClassNames(bemClassName('rank'), bemClassName('rank', medalModifier))}>
                        {rank}.
                      </span>
                      <span className={bemClassName('name')}>{team.name}</span>
                      <span className={bemClassNames(bemClassName('score'), bemClassName('score', medalModifier))}>
                        {team.score} pts.
                      </span>
                    </motion.div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </motion.div>
      </Container>
    </QuizPage>
  );
};

export default Podium;
