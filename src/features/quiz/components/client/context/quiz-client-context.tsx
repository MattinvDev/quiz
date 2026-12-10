import { createContext } from 'react';

import { SubmittedAnswer } from '@/features/quiz/hooks/use-answer';
import { ClientSession, Question, ServerSession } from '@/types/quiz';

export type QuizClientContextType = {
  clientId: string | undefined;
  serverSession: ServerSession | undefined;
  /** `null` when the team does not exist (anymore), `undefined` while loading. */
  clientSession: ClientSession | null | undefined;
  clientSessions: ClientSession[] | undefined;
  questions: Question[] | undefined;
  isFinalQuestion: boolean;
  /** All submitted answers for the currently active question, e.g. used to compare teams once answers are revealed. */
  currentQuestionAnswers: SubmittedAnswer[] | undefined;
  /** True once the reveal-triggered refetch of `currentQuestionAnswers` has resolved with the final set. */
  isCurrentQuestionAnswersReadyForReveal: boolean;
};

const QuizClientContext = createContext<QuizClientContextType>({
  clientId: undefined,
  serverSession: undefined,
  clientSession: undefined,
  clientSessions: undefined,
  questions: undefined,
  isFinalQuestion: false,
  currentQuestionAnswers: undefined,
  isCurrentQuestionAnswersReadyForReveal: false,
});

export default QuizClientContext;
