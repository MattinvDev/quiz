import { createContext } from 'react';

import { ClientSession, Question, ServerSession } from '@/types/quiz';

export type QuizServerContextType = {
  serverSession: ServerSession | undefined;
  clientSessions: ClientSession[] | undefined;
  questions: Question[] | undefined;
  isFinalQuestion: boolean;
  joinUrl: string | undefined;
};

const QuizServerContext = createContext<QuizServerContextType>({
  serverSession: undefined,
  clientSessions: undefined,
  questions: undefined,
  isFinalQuestion: false,
  joinUrl: undefined,
});

export default QuizServerContext;
