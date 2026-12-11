import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';

import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import { TWIST_EMOJI } from '@/features/quiz/utils/ending';

import '../plot-twist/plot-twist.scss';

/** Between the last two questions: teams bet on the last one on their phones. */
const Betting = () => {
  const t = useTranslations('quiz.wager');
  const { serverSession, clientSessions } = useQuizServerContext();
  const { data: ending } = useEnding(serverSession?.id, true);
  const maxBet = serverSession?.plotTwists.find(({ key }) => key === 'finalWager')?.points ?? 0;

  return (
    <ScreenFrame
      label={serverSession?.quizTitle}
      aside={
        <span className="screen__pill">
          <span className="screen__dot" aria-hidden="true" />
          {t('placed-count', { count: ending?.wagersPlaced ?? 0, total: clientSessions?.length ?? 0 })}
        </span>
      }>
      {/* The big-screen twist layout: a centred announcement. */}
      <div className="screen-twist">
        <motion.div
          className="screen-twist__intro"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.2, 0.95, 0.25, 1] }}>
          <span className="screen-twist__emoji" aria-hidden="true">
            {TWIST_EMOJI.finalWager}
          </span>
          <h1 className="screen-twist__title">{t('title')}</h1>
          <p className="screen-twist__body">{t('body', { max: maxBet })}</p>
          <span className="screen__pill">{t('screen-body')}</span>
        </motion.div>
      </div>
    </ScreenFrame>
  );
};

export default Betting;
