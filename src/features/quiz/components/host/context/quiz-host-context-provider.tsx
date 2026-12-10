'use client';

import { FC, PropsWithChildren, useEffect, useMemo } from 'react';

import QuizHostContext from '@/features/quiz/components/host/context/quiz-host-context';
import { useQuizQuestionAnswers } from '@/features/quiz/hooks/use-answer';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useQuestion } from '@/features/quiz/hooks/use-question';
import { useQuizServerGetActiveSession } from '@/features/quiz/hooks/use-server';

const ANSWERS_POLL_MS = 2000;

type QuizHostContextProviderProps = {
  gameId: string;
};

const QuizHostContextProvider: FC<PropsWithChildren<QuizHostContextProviderProps>> = ({ gameId, children }) => {
  // Always poll: the host may run the game from a phone and a laptop at once, and both must follow.
  const { data: serverSession } = useQuizServerGetActiveSession(gameId);
  const { id: serverSessionId, currentQuestion, currentQuestionEndTime, showAnswers } = serverSession ?? {};
  const { data: clientSessions } = useClientSessions(serverSessionId);
  const { data: questions } = useQuestion(gameId);

  const answersPayload = useMemo(
    () => ({ serverSessionId: serverSessionId ?? '', questionId: currentQuestion ?? 0 }),
    [serverSessionId, currentQuestion],
  );
  const { data: currentAnswers, refetch: refetchAnswers } = useQuizQuestionAnswers(
    answersPayload,
    !!serverSessionId && !!currentQuestion && (!!currentQuestionEndTime || !!showAnswers),
    showAnswers ? false : ANSWERS_POLL_MS,
  );

  // Polling stops at the reveal; fetch once more so last-second answers count.
  useEffect(() => {
    if (showAnswers) void refetchAnswers();
  }, [showAnswers, refetchAnswers]);

  const lastQuestionId = questions?.[questions.length - 1]?.id;
  const isFinalQuestion = currentQuestion === lastQuestionId;

  const context = useMemo(
    () => ({ serverSession, clientSessions, questions, isFinalQuestion, currentAnswers }),
    [serverSession, clientSessions, questions, isFinalQuestion, currentAnswers],
  );

  return <QuizHostContext.Provider value={context}>{children}</QuizHostContext.Provider>;
};

export default QuizHostContextProvider;
