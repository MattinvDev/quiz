import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import QRCode from 'react-qr-code';

import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { useBem } from '@/shared/hooks/useBem';

import './team-overview.scss';

type TeamOverviewProps = {
  showScores?: boolean;
};

const TEAM_OVERVIEW_SONG_FILE_PATH = QUIZ_MUSIC.teamOverview;
const TEAM_OVERVIEW_SONG_VOLUME = 0.3;
/** From this many teams the ranking runs in two columns. */
const TWO_COLUMNS_FROM = 9;

/** All teams (with a QR code for late joiners), or the ranking with scores. */
const TeamOverView = ({ showScores }: TeamOverviewProps) => {
  const { bemClassName, bemClassNames } = useBem('team-overview');
  const t = useTranslations('quiz.team-overview');
  const tScreen = useTranslations('quiz.screen');
  const { clientSessions, serverSession, joinUrl } = useQuizServerContext();
  const { showTeams } = serverSession ?? {};

  const sortedSessions = useMemo(
    () => (clientSessions ? [...clientSessions].sort((a, b) => b.score - a.score) : []),
    [clientSessions],
  );

  return (
    <ScreenFrame
      label={serverSession?.quizTitle}
      aside={<span className="screen__pill">{tScreen('teams-joined', { count: sortedSessions.length })}</span>}>
      {showTeams && (
        <QuizScreenMusic songFilePath={TEAM_OVERVIEW_SONG_FILE_PATH} songVolume={TEAM_OVERVIEW_SONG_VOLUME} />
      )}
      <div className={bemClassName()}>
        <h1 className={bemClassName('title')}>{t(showScores ? 'title-with-scores' : 'title')}</h1>
        {showScores ? (
          <ol
            className={bemClassNames(
              bemClassName('ranking'),
              bemClassName('ranking', 'two-columns', sortedSessions.length >= TWO_COLUMNS_FROM),
            )}
            style={{ '--rows': Math.ceil(sortedSessions.length / 2) } as React.CSSProperties}>
            {sortedSessions.map((team, index) => (
              <motion.li
                key={team.id}
                layout
                className={bemClassNames('screen__card', bemClassName('row'), bemClassName('row', 'top', index < 3))}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}>
                <span className={bemClassName('rank')}>{index + 1}</span>
                <span className={bemClassName('name')}>{team.name}</span>
                <span className={bemClassName('score')}>{tScreen('points', { count: team.score })}</span>
              </motion.li>
            ))}
          </ol>
        ) : (
          <ul className={`screen__chips ${bemClassName('teams')}`}>
            <AnimatePresence>
              {sortedSessions.map((team) => (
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
        )}
      </div>
      {!showScores && joinUrl && (
        <div className={`screen__card ${bemClassName('join')}`}>
          <div className={bemClassName('qr')}>
            <QRCode value={joinUrl} size={256} viewBox="0 0 256 256" fgColor="#2a2b55" bgColor="#ffffff" />
          </div>
          <span className={bemClassName('code')}>{serverSession?.joinCode}</span>
        </div>
      )}
    </ScreenFrame>
  );
};

export default TeamOverView;
