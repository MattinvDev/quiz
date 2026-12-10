'use client';

import { FC, PropsWithChildren, useEffect, useMemo, useState } from 'react';

import QuizHostContext from '@/features/quiz/components/host/context/quiz-host-context';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useQuestion } from '@/features/quiz/hooks/use-question';
import { useQuizServerGetActiveSession } from '@/features/quiz/hooks/use-server';

type QuizHostContextProviderProps = {
  gameId: string;
};

const QuizHostContextProvider: FC<PropsWithChildren<QuizHostContextProviderProps>> = ({
  gameId,
  children = undefined,
}) => {
  const [isServerSessionPollingEnabled, setIsServerSessionPollingEnabled] = useState(false);
  const { data: serverSession } = useQuizServerGetActiveSession(gameId, isServerSessionPollingEnabled);
  const {
    id: serverSessionId,
    currentQuestion,
    currentQuestionEndTime,
    showRankings,
    videoPlaying,
    revealPositions,
  } = serverSession ?? {};

  useEffect(() => {
    setIsServerSessionPollingEnabled(videoPlaying === true);
  }, [videoPlaying]);

  const hasAnyPodiumReveal = Boolean(revealPositions?.first || revealPositions?.second || revealPositions?.third);
  const retrieveClientSessions =
    (typeof showRankings === 'boolean' ? showRankings : false) ||
    currentQuestion == undefined ||
    hasAnyPodiumReveal ||
    // Also fetch while a question's timer is running, so we can compare the answer count against
    // the number of teams and end the timer early once everyone has answered.
    Boolean(currentQuestionEndTime);
  const { data: clientSessions } = useClientSessions(serverSessionId, retrieveClientSessions);
  const { data: questions } = useQuestion(gameId);

  const lastQuestionId = questions?.[questions.length - 1]?.id;
  const isFinalQuestion = currentQuestion === lastQuestionId;

  const context = useMemo(
    () => ({
      serverSession,
      clientSessions,
      questions,
      isFinalQuestion,
    }),
    [serverSession, clientSessions, questions, isFinalQuestion],
  );

  return <QuizHostContext.Provider value={context}>{children}</QuizHostContext.Provider>;
};

export default QuizHostContextProvider;
