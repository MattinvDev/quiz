import React from 'react';

import { useBem } from '@/shared/hooks/useBem';
import { ClientSession } from '@/types/quiz';

import './team.scss';

type TeamProps = ClientSession & {
  showScore?: boolean;
  index?: number;
};

const Team = ({ id, name, score, showScore, index }: TeamProps) => {
  const { bemClassName, bemClassNames } = useBem('team');
  const isOdd = index !== undefined && index % 2 === 0;
  const rank = index !== undefined ? index + 1 : 1;

  return (
    <span
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'with-score', showScore),
        bemClassName(null, 'odd', isOdd),
      )}
      key={id}>
      {showScore && <span className={bemClassName('ranking')}>{rank}.</span>}
      {name}
      {showScore && <span className={bemClassName('score')}> {score} pts.</span>}
    </span>
  );
};

export default Team;
