import { useTranslations } from 'next-intl';
import React from 'react';

import { ClientSession } from '@/types/quiz';

import './ranking-list.scss';

type RankingListProps = {
  teams: ClientSession[];
  /** Score to show per team; the stored score by default. */
  scoreOf?: (team: ClientSession) => number;
};

/** Teams by score, the top three highlighted. */
const RankingList = ({ teams, scoreOf = (team) => team.score }: RankingListProps) => {
  const t = useTranslations('quiz.host-panel');
  const sorted = [...teams].sort((a, b) => scoreOf(b) - scoreOf(a));

  return (
    <ol className="host-ranking">
      {sorted.map((team, index) => (
        <li key={team.id} className={`host-ranking__row${index < 3 ? ' host-ranking__row--top' : ''}`}>
          <span className="host-ranking__rank">{index + 1}</span>
          <span className="host-ranking__name">{team.name}</span>
          <span className="host-ranking__score">{t('points', { count: scoreOf(team) })}</span>
        </li>
      ))}
    </ol>
  );
};

export default RankingList;
