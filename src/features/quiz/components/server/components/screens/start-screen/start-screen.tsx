import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';
import QRCode from 'react-qr-code';

import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import { useBem } from '@/shared/hooks/useBem';

import './start-screen.scss';

/** The lobby: how to join, a QR code, and the teams popping in as they join. */
const StartScreen = () => {
  const { bemClassName } = useBem('lobby');
  const t = useTranslations('quiz.screen');
  const { serverSession, clientSessions, joinUrl } = useQuizServerContext();
  const teams = clientSessions ?? [];
  const host = joinUrl ? new URL(joinUrl).host : '';

  return (
    <ScreenFrame
      label={serverSession?.quizTitle}
      aside={
        <span className="screen__pill">
          {teams.length > 0 && <span className="screen__dot" aria-hidden="true" />}
          {t('teams-joined', { count: teams.length })}
        </span>
      }>
      <div className={bemClassName()}>
        <div className={bemClassName('join')}>
          <h1 className={bemClassName('title')}>{t('lobby-title')}</h1>
          <p className={bemClassName('steps')}>{t('lobby-go-to', { host })}</p>
          <p className={bemClassName('code')}>{serverSession?.joinCode}</p>
        </div>
        {joinUrl && (
          <div className={`screen__card ${bemClassName('qr')}`}>
            <div className={bemClassName('qr-code')}>
              <QRCode value={joinUrl} size={256} viewBox="0 0 256 256" fgColor="#2a2b55" bgColor="#ffffff" />
            </div>
            <span>{t('or-scan')}</span>
          </div>
        )}
      </div>
      <ul className={`screen__chips ${bemClassName('teams')}`} aria-label={t('teams')}>
        <AnimatePresence>
          {teams.map((team) => (
            <motion.li
              key={team.id}
              className="screen__chip"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
              <span className="screen__dot" aria-hidden="true" />
              {team.name}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </ScreenFrame>
  );
};

export default StartScreen;
