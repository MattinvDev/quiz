import { motion } from 'framer-motion';
import React from 'react';

import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import { useBem } from '@/shared/hooks/useBem';

import './answer.scss';

type AnswerProps = {
  answer: string;
  answerIndex: number;
  correctAnswerIndex?: number;
  totalAnswers: number;
};

const getAnswerLetter = (answerIndex: number) => String.fromCharCode(65 + answerIndex);

const Answer = ({ answer, answerIndex, correctAnswerIndex, totalAnswers }: AnswerProps) => {
  const { serverSession } = useQuizServerContext();
  const { showAnswers } = serverSession ?? {};
  const { bemClassName, bemClassNames } = useBem('answer');
  const isOdd = answerIndex % 2 === 0;
  const hasTotalAnswers = (typeof showAnswers === 'boolean' ? showAnswers : false) && totalAnswers !== 0;

  return (
    <motion.div
      key={answer}
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'correct', (showAnswers && answerIndex === correctAnswerIndex) ?? false),
        bemClassName(null, 'odd', isOdd),
        bemClassName(null, 'with-total', hasTotalAnswers),
      )}
      initial={{ opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.28 }}>
      <span className={bemClassName('letter')}>{getAnswerLetter(answerIndex)}</span>
      {answer}
      {hasTotalAnswers && <span className={bemClassName('total-answers')}> {totalAnswers}</span>}
    </motion.div>
  );
};

export default Answer;
