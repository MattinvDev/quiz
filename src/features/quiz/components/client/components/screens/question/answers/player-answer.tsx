import { Check, X } from 'lucide-react';
import React from 'react';

import { QuizAnswerState } from '@/enums/quiz-answer-state';
import { useBem } from '@/shared/hooks/useBem';

import './player-answer.scss';

type PlayerAnswerProps = {
  text: string;
  answerIndex: number;
  state: QuizAnswerState;
  /** Missing once the team can no longer pick. */
  onClick?: () => void;
};

/** One answer on the team's phone: a soft glass card with its letter (A–D) in front. */
const PlayerAnswer = ({ text, answerIndex, state, onClick }: PlayerAnswerProps) => {
  const { bemClassName, bemClassNames } = useBem('player-answer');
  const letter = String.fromCharCode(65 + answerIndex);

  return (
    <button
      type="button"
      className={bemClassNames(bemClassName(), bemClassName(null, state))}
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={state === QuizAnswerState.Selected}>
      <span className={bemClassName('letter')} aria-hidden="true">
        {letter}
      </span>
      <span className={bemClassName('text')}>{text}</span>
      {state === QuizAnswerState.Correct && <Check className={bemClassName('mark')} aria-hidden="true" />}
      {(state === QuizAnswerState.Wrong || state === QuizAnswerState.TooLate) && (
        <X className={bemClassName('mark')} aria-hidden="true" />
      )}
    </button>
  );
};

export default PlayerAnswer;
