'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './speed-podium.scss';

const middleAnimals = ['🐢', '🦔', '🐇', '🦊', '🐺', '🐆'] as const;

const SpeedPodium = () => {
  const { bemClassName, bemClassNames } = useBem('speed-podium');
  const { clientSessions, clientSession, serverSession } = useQuizClientContext();
  const { revealPositions } = serverSession ?? {};
  const t = useTranslations('quiz.speed-podium');

  const orderedSessions = useMemo(() => {
    // Sessions without a genuine totalSecondsUsed (0/null/undefined) are treated as
    // falsy/unstarted sessions and shouldn't be part of the speed ranking.
    const validSessions = clientSessions?.filter((session) => !!session.totalSecondsUsed);

    if (!validSessions || validSessions.length === 0) return undefined;

    return [...validSessions].sort((a, b) => a.totalSecondsUsed - b.totalSecondsUsed);
  }, [clientSessions]);

  const cards = useMemo(
    () =>
      (orderedSessions ?? []).map((session, index, list) => {
        const isFastest = index === 0;
        const isSlowest = index === list.length - 1;
        const animal = isSlowest ? '🐌' : isFastest ? '🏎️' : middleAnimals[(index - 1) % middleAnimals.length];
        const label = isSlowest ? t('slowest') : isFastest ? t('fastest') : t('middle');

        return {
          session,
          index,
          animal,
          label,
          isSlowest,
          isFastest,
        };
      }),
    [orderedSessions, t],
  );

  const isCurrentPlayerSlowest = cards.some(({ isSlowest, session }) => isSlowest && session.id === clientSession?.id);
  const isCurrentPlayerFastest = cards.some(({ isFastest, session }) => isFastest && session.id === clientSession?.id);

  const allRevealed = revealPositions?.slowest && revealPositions?.fastest;

  const description = useMemo(() => {
    if (isCurrentPlayerSlowest && isCurrentPlayerFastest) return t('you-are-both');
    if (isCurrentPlayerSlowest) return t('you-are-slowest');
    if (isCurrentPlayerFastest) return t('you-are-fastest');

    return t('you-are-neither');
  }, [isCurrentPlayerSlowest, isCurrentPlayerFastest, t]);

  return (
    <QuizPage theme={QuizThemeEnum.Purple}>
      <Container flex centered>
        {!allRevealed && <TextBlock title={serverSession?.quizTitle} description={t('look-at-main-screen')} centered />}
        {allRevealed && (
          <>
            <TextBlock title={t('title')} description={description} centered />
            <motion.div
              className={bemClassName('content')}
              layout
              transition={{ layout: { duration: 0.2, ease: 'easeInOut' } }}>
              <AnimatePresence initial={false}>
                {cards.map(({ session, animal, label, index, isSlowest, isFastest }) => (
                  <motion.article
                    key={session.id}
                    className={bemClassNames(
                      bemClassName('card'),
                      bemClassName('card', isSlowest ? 'slowest' : isFastest ? 'fastest' : 'middle'),
                      bemClassName('card', 'highlight', session.id === clientSession?.id),
                    )}
                    initial={{ opacity: 0, y: 24, scale: 0.92 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: session.id === clientSession?.id ? 1.04 : 1,
                    }}
                    transition={{
                      opacity: { delay: index * 0.12, duration: 0.4 },
                      y: { delay: index * 0.12, duration: 0.4, ease: [0.2, 0.95, 0.25, 1] },
                      scale: { delay: index * 0.12, duration: 0.4 },
                    }}>
                    <motion.div
                      className={bemClassName('card-inner')}
                      animate={isFastest ? { x: [0, 1.5, -1.5, 1, -1, 0] } : { y: [0, -4, 0] }}
                      transition={
                        isFastest
                          ? { duration: 0.16, ease: 'linear', repeat: Infinity, repeatDelay: 1.8 }
                          : { duration: 3.2, ease: 'easeInOut', repeat: Infinity }
                      }>
                      <motion.span
                        className={bemClassName('card-emoji')}
                        animate={
                          isSlowest
                            ? { rotate: [-2, 1, -1, 0] }
                            : isFastest
                              ? { rotate: [0, -3, 3, 0] }
                              : { y: [0, -3, 0] }
                        }
                        transition={
                          isSlowest
                            ? { duration: 4.5, ease: 'easeInOut', repeat: Infinity }
                            : isFastest
                              ? { duration: 0.24, ease: 'linear', repeat: Infinity, repeatDelay: 1.5 }
                              : { duration: 2.2, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.2 }
                        }>
                        {animal}
                      </motion.span>
                      <span className={bemClassName('card-label')}>{label}</span>
                      <span className={bemClassName('card-name')}>{session.name}</span>
                      <span className={bemClassName('card-time')}>{session.totalSecondsUsed}s</span>
                    </motion.div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </Container>
    </QuizPage>
  );
};

export default SpeedPodium;
