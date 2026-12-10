'use client';

import { FC, PropsWithChildren, useMemo } from 'react';

import QuizServerContext from '@/features/quiz/components/server/context/quiz-server-context';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useGameMusic } from '@/features/quiz/hooks/use-game-music';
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
  const { id: serverSessionId, currentQuestion } = serverSession ?? {};
  // Every screen shows teams: joining in the lobby, the answer counter, the rankings and podiums.
  const { data: clientSessions } = useClientSessions(serverSessionId);
  const { data: questions } = useQuestion(gameId);
  const { data: music } = useGameMusic(gameId);

  const lastQuestionId = questions?.[questions.length - 1]?.id;
  const isFinalQuestion = currentQuestion === lastQuestionId;

  const context = useMemo(
    () => ({
      serverSession,
      clientSessions,
      questions,
      isFinalQuestion,
      joinUrl: serverSession ? `${joinBaseUrl}/join/${serverSession.joinCode}` : undefined,
      music,
    }),
    [serverSession, clientSessions, questions, isFinalQuestion, joinBaseUrl, music],
  );

  return <QuizServerContext.Provider value={context}>{children}</QuizServerContext.Provider>;
};

export default QuizServerContextProvider;
