import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React from 'react';

import TeamPill from '@/features/quiz/components/shared/teams/team-pill';
import { useBem } from '@/shared/hooks/useBem';
import { ClientSession } from '@/types/quiz';

import './teams.scss';

type TeamsProps = {
  title?: string;
  teams?: ClientSession[];
  showRankings?: boolean;
  highlightId?: string;
};

const Teams = ({ title, teams, showRankings, highlightId }: TeamsProps) => {
  const { bemClassName } = useBem('teams');
  const t = useTranslations('quiz.teams');

  if (!teams) return null;

  if (showRankings) {
    teams = [...teams].sort((a, b) => b.score - a.score);
  }

  return (
    <motion.div className={bemClassName()} layout transition={{ layout: { duration: 0.2, ease: 'easeInOut' } }}>
      <h4>{title}</h4>
      <div className={bemClassName('content')}>
        {teams?.length > 0 ? (
          <AnimatePresence>
            {teams.map((team, index) => (
              <motion.span
                key={team.id}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28 }}>
                <TeamPill
                  {...team}
                  index={index}
                  showRankings={typeof showRankings === 'boolean' ? showRankings : false}
                  highlight={team.id === highlightId}
                />
              </motion.span>
            ))}
          </AnimatePresence>
        ) : (
          <p>{t('no-teams')}</p>
        )}
      </div>
    </motion.div>
  );
};

export default Teams;
