import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { getCorrectedClientSessions } from '@/features/quiz/utils/speed-corrections';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './ultimate-winner.scss';

const ULTIMATE_WINNER_SONG_FILE_PATH = QUIZ_MUSIC.ultimateWinner;
const ULTIMATE_WINNER_SONG_VOLUME = 0.5;

const confettiPieces = [
  { left: 8, delay: '0s', duration: '2.1s', color: 'var(--quiz-red-600)' },
  { left: 20, delay: '0.15s', duration: '2.35s', color: 'var(--orange)' },
  { left: 32, delay: '0.25s', duration: '2s', color: 'var(--blue)' },
  { left: 44, delay: '0.1s', duration: '2.25s', color: 'var(--brown-600)' },
  { left: 56, delay: '0.18s', duration: '2.15s', color: 'var(--yellow)' },
  { left: 68, delay: '0.3s', duration: '2.4s', color: 'var(--quiz-red-600)' },
  { left: 80, delay: '0.12s', duration: '2.05s', color: 'var(--blue)' },
  { left: 92, delay: '0.22s', duration: '2.3s', color: 'var(--yellow)' },
] as const;

const UltimateWinner = () => {
  const { bemClassName, bemClassNames } = useBem('ultimate-winner');
  const t = useTranslations('quiz.ultimate-winner');
  const { clientSessions } = useQuizServerContext();

  // Speed corrections are never persisted to the database, so the winner is
  // derived here from the locally-corrected scores instead of the raw ones.
  const winner = useMemo(() => {
    const correctedSessions = getCorrectedClientSessions(clientSessions);

    if (correctedSessions.length === 0) return undefined;

    return [...correctedSessions].sort((a, b) => b.score - a.score)[0];
  }, [clientSessions]);

  if (!winner) {
    return null;
  }

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <QuizScreenMusic songFilePath={ULTIMATE_WINNER_SONG_FILE_PATH} songVolume={ULTIMATE_WINNER_SONG_VOLUME} />
      <Container flex centered>
        <div className={bemClassName('title')}>
          <TextBlock title={t('title')} />
        </div>
        <motion.article
          className={bemClassName('card')}
          initial={{ opacity: 0, scale: 0.6, rotate: -6 }}
          animate={{
            opacity: 1,
            scale: 1,
            rotate: 0,
            y: [0, -10, 0],
          }}
          transition={{
            opacity: { duration: 0.7, ease: [0.2, 0.95, 0.25, 1] },
            scale: { duration: 0.7, ease: [0.2, 0.95, 0.25, 1] },
            rotate: { duration: 0.7, ease: [0.2, 0.95, 0.25, 1] },
            y: { delay: 0.75, duration: 2.4, ease: 'easeInOut', repeat: Infinity },
          }}>
          <span className={bemClassName('confetti')} aria-hidden="true">
            {confettiPieces.map(({ left, delay, duration, color }, confettiIndex) => (
              <span
                key={`winner-confetti-${confettiIndex}`}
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
          <motion.div
            className={bemClassName('card-content')}
            animate={{ rotate: [0, -1.5, 1.5, -1, 1, 0] }}
            transition={{ delay: 0.8, duration: 1.5, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.2 }}>
            <span className={bemClassName('trophy')}>🏆</span>
            <span className={bemClassName('name')}>{winner.name}</span>
            <span className={bemClassNames(bemClassName('score'))}>{winner.score} pts.</span>
          </motion.div>
        </motion.article>
      </Container>
    </QuizPage>
  );
};

export default UltimateWinner;
