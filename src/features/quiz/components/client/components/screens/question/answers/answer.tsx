import React from 'react';

import { QuizAnswerState } from '@/enums/quiz-answer-state';
import { useBem } from '@/shared/hooks/useBem';

import './answer.scss';

export type AnswerProps = {
  text: string;
  answerIndex: number;
  state?: QuizAnswerState;
  onClick?: () => void;
};

const getAnswerLetter = (answerIndex: number) => String.fromCharCode(65 + answerIndex);

const Answer = ({ text, answerIndex, state = QuizAnswerState.Default, onClick }: AnswerProps) => {
  const { bemClassName, bemClassNames } = useBem('answer');

  const isDisabled = state === QuizAnswerState.ReadOnly || state === QuizAnswerState.TooLate;

  return (
    <button
      type="button"
      className={bemClassNames(bemClassName(), bemClassName(null, state))}
      onClick={onClick}
      disabled={isDisabled}
      aria-pressed={state === QuizAnswerState.Selected}>
      <span className={bemClassName('letter')}>{getAnswerLetter(answerIndex)}</span>
      {text}
    </button>
  );
};

export default Answer;
