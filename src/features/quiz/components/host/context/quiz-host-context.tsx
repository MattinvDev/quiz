import { createContext } from 'react';

import type { SubmittedAnswer } from '@/features/quiz/hooks/use-answer';
import { ClientSession, Question, ServerSession } from '@/types/quiz';

export type QuizHostContextType = {
  serverSession: ServerSession | undefined;
  clientSessions: ClientSession[] | undefined;
  questions: Question[] | undefined;
  isFinalQuestion: boolean;
  /** Answers to the current question, polled while its timer runs and fetched again at the reveal. */
  currentAnswers: SubmittedAnswer[] | undefined;
};

const QuizHostContext = createContext<QuizHostContextType>({
  serverSession: undefined,
  clientSessions: undefined,
  questions: undefined,
  isFinalQuestion: false,
  currentAnswers: undefined,
});

export default QuizHostContext;
