import { createContext } from 'react';

import { GameMusic } from '@/types/music';
import { ClientSession, Question, ServerSession } from '@/types/quiz';

export type QuizServerContextType = {
  serverSession: ServerSession | undefined;
  clientSessions: ClientSession[] | undefined;
  questions: Question[] | undefined;
  isFinalQuestion: boolean;
  joinUrl: string | undefined;
  /** Songs per screen; `undefined` while loading. */
  music: GameMusic | undefined;
};

const QuizServerContext = createContext<QuizServerContextType>({
  serverSession: undefined,
  clientSessions: undefined,
  questions: undefined,
  isFinalQuestion: false,
  joinUrl: undefined,
  music: undefined,
});

export default QuizServerContext;
