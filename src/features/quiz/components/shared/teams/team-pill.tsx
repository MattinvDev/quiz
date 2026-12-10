import React from 'react';

import { useBem } from '@/shared/hooks/useBem';
import { ClientSession } from '@/types/quiz';

import './team-pill.scss';

type TeamPillProps = ClientSession & {
  showRankings: boolean;
  index: number;
  highlight?: boolean;
};

const TeamPill = ({ id, name, score, showRankings, index, highlight }: TeamPillProps) => {
  const { bemClassName, bemClassNames } = useBem('team-pill');

  return (
    <span
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'with-rankings', showRankings),
        bemClassName(null, 'highlight', highlight),
      )}
      key={id}>
      {showRankings && <span className={bemClassName('ranking')}>{index + 1}.</span>}
      {name}
      {showRankings && <span className={bemClassName('score')}>{score} pts.</span>}
    </span>
  );
};

export default TeamPill;
