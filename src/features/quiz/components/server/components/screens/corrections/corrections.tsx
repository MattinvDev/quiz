import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { getSpeedCorrections } from '@/features/quiz/utils/speed-corrections';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './corrections.scss';

const CORRECTIONS_SONG_FILE_PATH = QUIZ_MUSIC.corrections;
const CORRECTIONS_SONG_VOLUME = 0.5;

const Corrections = () => {
  const { bemClassName, bemClassNames } = useBem('corrections');
  const t = useTranslations('quiz.corrections');
  const { clientSessions } = useQuizServerContext();

  const corrections = useMemo(() => getSpeedCorrections(clientSessions), [clientSessions]);

  if (corrections.length === 0) {
    return null;
  }

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <QuizScreenMusic songFilePath={CORRECTIONS_SONG_FILE_PATH} songVolume={CORRECTIONS_SONG_VOLUME} />
      <Container flex centered>
        <div className={bemClassName('header')}>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.2, 0.95, 0.25, 1] }}>
            <TextBlock title={t('title')} />
          </motion.div>
        </div>

        <motion.div
          className={bemClassName('content')}
          layout
          transition={{ layout: { duration: 0.3, ease: 'easeInOut' } }}>
          <AnimatePresence initial={false}>
            {corrections.map((correction, index) => {
              const isNegative = correction.scoreDelta < 0;
              const emoji = isNegative ? '❌' : '✅';

              return (
                <motion.article
                  key={correction.id}
                  className={bemClassNames(
                    bemClassName('card'),
                    bemClassName('card', isNegative ? 'penalty' : 'bonus'),
                  )}
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 20 }}
                  transition={{
                    delay: index * 0.2,
                    duration: 0.6,
                    ease: [0.2, 0.95, 0.25, 1],
                  }}>
                  <div className={bemClassName('card-inner')}>
                    <span className={bemClassName('emoji')}>{emoji}</span>
                    <span className={bemClassName('name')}>{correction.name}</span>

                    <div className={bemClassName('score-transition')}>
                      <motion.div
                        className={bemClassName('score-before')}
                        initial={{ opacity: 1, x: 0 }}
                        animate={{ opacity: 0, x: -20 }}
                        transition={{ delay: 0.8 + index * 0.2, duration: 0.4 }}>
                        <span className={bemClassName('score-label')}>{t('before')}</span>
                        <span className={bemClassName('score-value')}>{correction.beforeScore} pts</span>
                      </motion.div>

                      <motion.div
                        className={bemClassNames(
                          bemClassName('score-delta'),
                          bemClassName('score-delta', isNegative ? 'negative' : 'positive'),
                        )}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 1 + index * 0.2, duration: 0.4 }}>
                        {isNegative ? '-' : '+'}
                        {Math.abs(correction.scoreDelta)}
                      </motion.div>

                      <motion.div
                        className={bemClassName('score-after')}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1 + index * 0.2, duration: 0.4 }}>
                        <span className={bemClassName('score-label')}>{t('after')}</span>
                        <span
                          className={bemClassNames(
                            bemClassName('score-value'),
                            bemClassName('score-value', isNegative ? 'negative' : 'positive'),
                          )}>
                          {correction.afterScore} pts
                        </span>
                      </motion.div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </Container>
    </QuizPage>
  );
};

export default Corrections;
