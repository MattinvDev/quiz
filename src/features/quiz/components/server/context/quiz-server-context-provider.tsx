'use client';

import { FC, PropsWithChildren, useMemo } from 'react';

import QuizServerContext from '@/features/quiz/components/server/context/quiz-server-context';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useQuestion } from '@/features/quiz/hooks/use-question';
import { useQuizServerGetActiveSession } from '@/features/quiz/hooks/use-server';

type QuizServerContextProviderProps = {
  gameId: string;
  /** Absolute URL players open to join (`<origin>/join/<code>`), shown as QR code. */
  joinBaseUrl: string;
};

const QuizServerContextProvider: FC<PropsWithChildren<QuizServerContextProviderProps>> = ({
  gameId,
  joinBaseUrl,
  children = undefined,
}) => {
  const { data: serverSession } = useQuizServerGetActiveSession(gameId);
  const { id: serverSessionId, showTeams, showRankings, currentQuestion, revealPositions } = serverSession ?? {};
  const hasAnyPodiumReveal = Boolean(revealPositions?.first || revealPositions?.second || revealPositions?.third);
  const retrieveClientSessions =
    (typeof showRankings === 'boolean' ? showRankings : false) ||
    (typeof showTeams === 'boolean' ? showTeams : false) ||
    hasAnyPodiumReveal;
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
      joinUrl: serverSession ? `${joinBaseUrl}/join/${serverSession.joinCode}` : undefined,
    }),
    [serverSession, clientSessions, questions, isFinalQuestion, joinBaseUrl],
  );

  return <QuizServerContext.Provider value={context}>{children}</QuizServerContext.Provider>;
};

export default QuizServerContextProvider;
