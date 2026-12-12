'use client';

import { FC, PropsWithChildren, useEffect, useMemo } from 'react';

import QuizServerContext from '@/features/quiz/components/server/context/quiz-server-context';
import { prepareSpotify } from '@/features/quiz/components/shared/quiz-screen-music/spotify-player';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useGameMusic } from '@/features/quiz/hooks/use-game-music';
import { useQuestion } from '@/features/quiz/hooks/use-question';
import { useQuizServerGetActiveSession } from '@/features/quiz/hooks/use-server';
import type { GameMusic } from '@/types/music';

const hasSpotifySong = (music: GameMusic) =>
  Object.values(music)
    .flat()
    .some((song) => song?.provider === 'spotify');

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

  // Connects the Spotify player while the lobby is up, so the first Spotify song starts right away.
  useEffect(() => {
    if (music && hasSpotifySong(music)) void prepareSpotify().catch(() => undefined);
  }, [music]);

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
