import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import QRCode from 'react-qr-code';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import Team from '@/features/quiz/components/server/components/screens/team-overview/team';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuizScreenMusic from '@/features/quiz/components/shared/quiz-screen-music/quiz-screen-music';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

import './team-overview.scss';

type TeamOverviewProps = {
  showScores?: boolean;
};

const TEAM_OVERVIEW_SONG_FILE_PATH = QUIZ_MUSIC.teamOverview;
const TEAM_OVERVIEW_SONG_VOLUME = 0.3;

const TeamOverView = ({ showScores }: TeamOverviewProps) => {
  const { bemClassName } = useBem('team-overview');
  const t = useTranslations('quiz.team-overview');
  const { clientSessions, serverSession, joinUrl } = useQuizServerContext();
  const { showTeams } = serverSession ?? {};

  const sortedSessions = useMemo(
    () => (clientSessions ? [...clientSessions].sort((a, b) => b.score - a.score) : []),
    [clientSessions],
  );

  return (
    <QuizPage theme={QuizThemeEnum.Red}>
      {showTeams && (
        <QuizScreenMusic songFilePath={TEAM_OVERVIEW_SONG_FILE_PATH} songVolume={TEAM_OVERVIEW_SONG_VOLUME} />
      )}
      <Container flex centered>
        <TextBlock title={t(showScores ? 'title-with-scores' : 'title')} />
        <motion.div className={bemClassName()} layout transition={{ layout: { duration: 0.2, ease: 'easeInOut' } }}>
          <div className={bemClassName('content')}>
            <AnimatePresence>
              {sortedSessions?.map((team, index) => (
                <motion.span
                  key={team.id}
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}>
                  {/* @ts-ignore only used for even/odd determination */}
                  <Team {...team} showScore={showScores} index={index} />
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
        <div className={bemClassName('qr-code')}>
          <QRCode
            value={joinUrl ?? ''}
            size={180}
            style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
            viewBox={'0 0 256 256'}
            fgColor="var(--quiz-red-600)"
            bgColor="transparent"
          />
        </div>
      </Container>
    </QuizPage>
  );
};

export default TeamOverView;
