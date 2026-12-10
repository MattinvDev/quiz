import React from 'react';

import { QuizAnswerState } from '@/enums/quiz-answer-state';
import Answer from '@/features/quiz/components/client/components/screens/question/answers/answer';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useBem } from '@/shared/hooks/useBem';

import './simple-answers.scss';

export type QuizAnswersProps = {
  answers?: string[];
  readOnly?: boolean;
  correctAnswerIndex?: number;
  submitDisabled?: boolean;
};

const SimpleAnswers = ({ answers, readOnly = false, correctAnswerIndex }: QuizAnswersProps) => {
  const { bemClassName } = useBem('quiz-answers');
  const { serverSession } = useQuizHostContext();
  const { id: serverSessionId, showAnswers } = serverSession ?? {};

  const getAnswerState = (index: number): QuizAnswerState => {
    if (showAnswers) {
      if (index === correctAnswerIndex) return QuizAnswerState.Correct;
      return QuizAnswerState.ReadOnly;
    }

    if (readOnly) return QuizAnswerState.ReadOnly;

    return QuizAnswerState.Default;
  };

  if (!answers?.length || serverSessionId === undefined) {
    return null;
  }

  return (
    <div className={bemClassName()}>
      <div className={bemClassName('list')}>
        {answers!.map((answer: string, index: number) => (
          <Answer key={index} text={answer} answerIndex={index} state={getAnswerState(index)} />
        ))}
      </div>
    </div>
  );
};

export default SimpleAnswers;
