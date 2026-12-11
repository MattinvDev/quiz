import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';

import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { useEnding } from '@/features/quiz/hooks/use-ending';
import useTwistText from '@/features/quiz/hooks/use-twist-text';
import { getTwistStage, TWIST_EMOJI, withNames } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import './plot-twist.scss';

const TWIST_SONG_VOLUME = 0.5;

/** A plot twist on the big screen: first what it does, then (after the host reveals it) who it hits. */
const PlotTwist = () => {
  const { bemClassName, bemClassNames } = useBem('screen-twist');
  const t = useTranslations('quiz.plot-twists');
  const tScreen = useTranslations('quiz.screen');
  const text = useTwistText();
  const { serverSession, clientSessions, music } = useQuizServerContext();
  const { data: ending } = useEnding(serverSession?.id, true);
  const stage = getTwistStage(serverSession);

  if (!stage) return null;

  const { key } = stage.twist;
  const outcome = ending?.twists[stage.index];
  // The screen is not the owner's preview: effects only arrive once revealed.
  const effects = stage.revealed ? withNames(outcome?.effects, clientSessions) : [];
  const voting = key === 'sabotage' && !stage.revealed;

  return (
    <ScreenFrame
      label={serverSession?.quizTitle}
      aside={
        voting ? (
          <span className="screen__pill">
            <span className="screen__dot" aria-hidden="true" />
            {t('votes-cast', { count: ending?.votesCast ?? 0, total: clientSessions?.length ?? 0 })}
          </span>
        ) : undefined
      }>
      <QuizScreenMusic
        song={key === 'speed' ? music?.speedPodium : music?.corrections}
        songVolume={TWIST_SONG_VOLUME}
      />
      <div className={bemClassName()}>
        <motion.div
          key={key}
          className={bemClassName('intro')}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.2, 0.95, 0.25, 1] }}>
          <p className="screen__eyebrow">{t('eyebrow', { number: stage.number, total: stage.total })}</p>
          <span className={bemClassName('emoji')} aria-hidden="true">
            {TWIST_EMOJI[key]}
          </span>
          <h1 className={bemClassName('title')}>{text.name(key)}</h1>
          <p className={bemClassName('body')}>{text.body(stage.twist)}</p>
          {stage.revealed && outcome?.questionNumber !== undefined && (
            <span className="screen__pill">{t('question-number', { number: outcome.questionNumber })}</span>
          )}
        </motion.div>

        {stage.revealed && (
          <AnimatePresence>
            {effects.length === 0 ? (
              <motion.p
                className={bemClassName('nobody')}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}>
                {t('nobody')}
              </motion.p>
            ) : (
              <ul className={bemClassName('effects')}>
                {effects.map((effect, index) => {
                  const up = effect.delta > 0;

                  return (
                    <motion.li
                      key={`${effect.teamId}-${effect.delta}`}
                      className={bemClassNames('screen__card', bemClassName('effect'))}
                      initial={{ opacity: 0, scale: 0.8, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: index * 0.15, duration: 0.5, ease: [0.2, 0.95, 0.25, 1] }}>
                      <span className={bemClassName('name')}>{effect.name}</span>
                      <span className={bemClassName('detail')}>{text.detail(key, effect)}</span>
                      <span className={bemClassName('scores')}>
                        {tScreen('points', { count: effect.before })}
                        <span aria-hidden="true">→</span>
                        <strong>{tScreen('points', { count: effect.after })}</strong>
                      </span>
                      <motion.span
                        className={bemClassNames(bemClassName('delta'), bemClassName('delta', up ? 'up' : 'down'))}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.4 + index * 0.15, type: 'spring', stiffness: 400, damping: 18 }}>
                        {up ? `+${effect.delta}` : `−${Math.abs(effect.delta)}`}
                      </motion.span>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </AnimatePresence>
        )}
      </div>
    </ScreenFrame>
  );
};

export default PlotTwist;
