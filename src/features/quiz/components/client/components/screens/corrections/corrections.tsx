'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { getSpeedCorrections } from '@/features/quiz/utils/speed-corrections';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './corrections.scss';

const Corrections = () => {
  const { bemClassName, bemClassNames } = useBem('corrections');
  const t = useTranslations('quiz.corrections');
  const { clientSessions, clientSession } = useQuizClientContext();

  const corrections = useMemo(() => getSpeedCorrections(clientSessions), [clientSessions]);

  const ownCorrection = corrections.find((correction) => correction.id === clientSession?.id);

  const description = useMemo(() => {
    if (!ownCorrection) return t('you-are-unaffected');
    if (ownCorrection.scoreDelta < 0) return t('you-lost-points', { points: Math.abs(ownCorrection.scoreDelta) });

    return t('you-gained-points', { points: ownCorrection.scoreDelta });
  }, [ownCorrection, t]);

  if (corrections.length === 0) {
    return null;
  }

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <Container flex centered>
        <TextBlock title={t('title')} description={description} centered />

        <motion.div
          className={bemClassName('content')}
          layout
          transition={{ layout: { duration: 0.3, ease: 'easeInOut' } }}>
          <AnimatePresence initial={false}>
            {corrections.map((correction, index) => {
              const isNegative = correction.scoreDelta < 0;
              const emoji = isNegative ? '❌' : '✅';
              const isOwnCard = correction.id === clientSession?.id;

              return (
                <motion.article
                  key={correction.id}
                  className={bemClassNames(
                    bemClassName('card'),
                    bemClassName('card', isNegative ? 'penalty' : 'bonus'),
                    bemClassName('card', 'highlight', isOwnCard),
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
