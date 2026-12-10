'use client';

import { FC, PropsWithChildren, useEffect, useMemo, useRef, useState } from 'react';

import QuizClientContext from '@/features/quiz/components/client/context/quiz-client-context';
import { useQuizQuestionAnswers } from '@/features/quiz/hooks/use-answer';
import { useClient } from '@/features/quiz/hooks/use-client';
import { useClientSessions } from '@/features/quiz/hooks/use-client-sessions';
import { useQuestion } from '@/features/quiz/hooks/use-question';
import { useQuizServerGetActiveSession } from '@/features/quiz/hooks/use-server';

type QuizClientContextProviderProps = {
  clientId: string;
};

const QuizClientContextProvider: FC<PropsWithChildren<QuizClientContextProviderProps>> = ({
  clientId,
  children = undefined,
}) => {
  const { data: clientSession } = useClient(clientId);
  const { data: serverSession } = useQuizServerGetActiveSession(clientSession?.sessionId);
  const {
    id: serverSessionId,
    showTeams,
    showRankings,
    showAnswers,
    currentQuestion,
    revealPositions,
  } = serverSession ?? {};
  const { data: questions } = useQuestion(serverSessionId);
  const hasAnyPodiumReveal = Boolean(revealPositions?.first || revealPositions?.second || revealPositions?.third);
  // Only the teams/podium screens need live updates, so keep polling those. Rankings and the
  // answer reveal each only need a single fresh fetch (see the effect below), not continuous
  // polling — this relieves the server from unnecessary load on those screens.
  const shouldPollClientSessions = (typeof showTeams === 'boolean' ? showTeams : false) || hasAnyPodiumReveal;
  const retrieveClientSessions =
    shouldPollClientSessions ||
    (typeof showRankings === 'boolean' ? showRankings : false) ||
    (typeof showAnswers === 'boolean' ? showAnswers : false);
  const { data: clientSessions, refetch: refetchClientSessions } = useClientSessions(
    serverSessionId,
    retrieveClientSessions,
    shouldPollClientSessions ? 2000 : false,
  );
  const canRetrieveCurrentQuestionAnswers = !!serverSessionId && typeof currentQuestion === 'number';
  const { data: currentQuestionAnswers, refetch: refetchCurrentQuestionAnswers } = useQuizQuestionAnswers(
    { serverSessionId: serverSessionId ?? '', questionId: currentQuestion ?? 0 },
    canRetrieveCurrentQuestionAnswers,
  );

  // Fetch once more right when the question finishes and answers get revealed, so the "fun fact"
  // comparison has the complete/final set of answers and client sessions instead of a
  // near-empty/stale snapshot. No continuous polling — just a single refetch on that transition.
  // `isRevealDataReady` only flips to `true` once both refetches actually resolve, so consumers
  // (e.g. the fun fact effect) can wait for it instead of racing against it.
  // The rankings screen gets its own single refetch when it starts showing, for the same reason.
  const [isRevealDataReady, setIsRevealDataReady] = useState(false);
  const previousShowAnswersRef = useRef(showAnswers);
  const previousShowRankingsRef = useRef(showRankings);

  useEffect(() => {
    const previousShowAnswers = previousShowAnswersRef.current;
    const previousShowRankings = previousShowRankingsRef.current;
    previousShowAnswersRef.current = showAnswers;
    previousShowRankingsRef.current = showRankings;

    if (!showAnswers) {
      setIsRevealDataReady(false);
    }

    if (showAnswers && !previousShowAnswers) {
      setIsRevealDataReady(false);
      // React Query's refetch() resolves with the error instead of rejecting.
      void Promise.all([refetchCurrentQuestionAnswers(), refetchClientSessions()]).finally(() =>
        setIsRevealDataReady(true),
      );

      return;
    }

    if (showRankings && !previousShowRankings) {
      void refetchClientSessions();
    }
  }, [showAnswers, showRankings, refetchCurrentQuestionAnswers, refetchClientSessions]);

  const lastQuestionId = questions?.[questions.length - 1]?.id;
  const isFinalQuestion = currentQuestion === lastQuestionId;

  const context = useMemo(
    () => ({
      clientId,
      serverSession,
      clientSession,
      questions,
      clientSessions,
      isFinalQuestion,
      currentQuestionAnswers,
      isCurrentQuestionAnswersReadyForReveal: isRevealDataReady,
    }),
    [
      clientId,
      serverSession,
      clientSession,
      questions,
      clientSessions,
      isFinalQuestion,
      currentQuestionAnswers,
      isRevealDataReady,
    ],
  );

  return <QuizClientContext.Provider value={context}>{children}</QuizClientContext.Provider>;
};

export default QuizClientContextProvider;
