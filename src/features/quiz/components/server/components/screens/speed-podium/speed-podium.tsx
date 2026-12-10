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

import './speed-podium.scss';

const SPEED_PODIUM_SONG_FILE_PATH = QUIZ_MUSIC.speedPodium;
const SPEED_PODIUM_SONG_VOLUME = 0.5;

const SpeedPodium = () => {
  const { bemClassName, bemClassNames } = useBem('speed-podium');
  const t = useTranslations('quiz.speed-podium');
  const { clientSessions, serverSession } = useQuizServerContext();
  const { revealPositions } = serverSession ?? {};

  const slowest = useMemo(() => {
    // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
    // falsy/unstarted sessions and shouldn't be part of the speed ranking.
    const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

    if (!validSessions || validSessions.length === 0) return undefined;

    return [...validSessions].sort((a, b) => b.totalSecondsUsed - a.totalSecondsUsed)[0];
  }, [clientSessions]);

  const fastest = useMemo(() => {
    // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
    // falsy/unstarted sessions and shouldn't be part of the speed ranking.
    const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

    if (!validSessions || validSessions.length === 0) return undefined;

    return [...validSessions].sort((a, b) => a.totalSecondsUsed - b.totalSecondsUsed)[0];
  }, [clientSessions]);

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <QuizScreenMusic songFilePath={SPEED_PODIUM_SONG_FILE_PATH} songVolume={SPEED_PODIUM_SONG_VOLUME} />
      <Container flex centered>
        <div className={bemClassName('title')}>
          <TextBlock title={t('title')} />
        </div>
        <div className={bemClassName('content')}>
          <AnimatePresence>
            {revealPositions?.slowest && slowest && (
              <motion.article
                key="slowest"
                className={bemClassNames(bemClassName('card'), bemClassName('card', 'snail'))}
                initial={{ x: -340, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{
                  x: { duration: 3.6, ease: [0.04, 0.0, 0.25, 1] },
                  opacity: { duration: 3.6, ease: 'linear' },
                }}>
                <div className={bemClassName('card-inner')}>
                  <motion.span
                    className={bemClassName('card-emoji')}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ delay: 4, duration: 4.5, ease: 'easeInOut', repeat: Infinity }}>
                    🐌
                  </motion.span>
                  <span className={bemClassName('card-label')}>{t('slowest')}</span>
                  <span className={bemClassName('card-name')}>{slowest.name}</span>
                  <span className={bemClassName('card-time')}>{slowest.totalSecondsUsed}s</span>
                </div>
              </motion.article>
            )}

            {revealPositions?.fastest && fastest && (
              <motion.article
                key="fastest"
                className={bemClassNames(bemClassName('card'), bemClassName('card', 'car'))}
                initial={{ x: 340, opacity: 0, scale: 0.75, rotate: -4 }}
                animate={{ x: 0, opacity: 1, scale: 1, rotate: 0 }}
                transition={{
                  x: { duration: 0.22, ease: [0.1, 0.85, 0.2, 1.15] },
                  opacity: { duration: 0.15 },
                  scale: { duration: 0.22, ease: [0.1, 0.85, 0.2, 1.15] },
                  rotate: { duration: 0.22 },
                }}>
                <motion.div
                  className={bemClassName('card-inner')}
                  animate={{ x: [0, 1.5, -1.5, 1, -1, 0] }}
                  transition={{ delay: 0.3, duration: 0.14, ease: 'linear', repeat: Infinity, repeatDelay: 1.8 }}>
                  <motion.span
                    className={bemClassName('card-emoji')}
                    animate={{ rotate: [-2, 2, -1.5, 1.5, 0] }}
                    transition={{ delay: 0.3, duration: 0.14, ease: 'linear', repeat: Infinity, repeatDelay: 1.8 }}>
                    🏎️
                  </motion.span>
                  <span className={bemClassName('card-label')}>{t('fastest')}</span>
                  <span className={bemClassName('card-name')}>{fastest.name}</span>
                  <span className={bemClassName('card-time')}>{fastest.totalSecondsUsed}s</span>
                </motion.div>
              </motion.article>
            )}
          </AnimatePresence>
        </div>
      </Container>
    </QuizPage>
  );
};

export default SpeedPodium;
