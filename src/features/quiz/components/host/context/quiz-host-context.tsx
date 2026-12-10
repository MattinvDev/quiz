import { createContext } from 'react';

import { ClientSession, Question, ServerSession } from '@/types/quiz';

export type QuizHostContextType = {
  serverSession: ServerSession | undefined;
  clientSessions: ClientSession[] | undefined;
  questions: Question[] | undefined;
  isFinalQuestion: boolean;
};

const QuizHostContext = createContext<QuizHostContextType>({
  serverSession: undefined,
  clientSessions: undefined,
  questions: undefined,
  isFinalQuestion: false,
});

export default QuizHostContext;
