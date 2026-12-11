import { useCallback } from 'react';

import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';

type UseQuestionActionsParams = {
  id?: string;
  duration?: number;
  nextQuestionId?: number;
  videoFinished?: boolean | null;
  /** The next question is the last one and the final wager is on: "next" opens the betting first. */
  opensBetting?: boolean;
};

const useQuestionActions = ({
  id,
  duration,
  nextQuestionId,
  videoFinished,
  opensBetting,
}: UseQuestionActionsParams) => {
  const { mutate, isPending } = useQuizServerUpdateSession();

  const handleForceVideoFinished = useCallback(() => {
    if (!id || videoFinished) return;

    mutate({ id, videoFinished: true, videoPlaying: false });
  }, [id, mutate, videoFinished]);

  const handleForceVideoAnswerFinished = useCallback(() => {
    if (!id || videoFinished) return;

    mutate({ id, videoFinished: true, videoPlaying: false, showAnswers: true });
  }, [id, mutate, videoFinished]);

  const handleShowAnswers = useCallback(() => {
    if (!id) return;

    mutate({
      id,
      showAnswers: true,
    });
  }, [id, mutate]);

  const handlePlayVideo = useCallback(() => {
    if (!id) return;

    mutate({
      id,
      videoPlaying: true,
    });
  }, [id, mutate]);

  const handleStartTimer = useCallback(() => {
    if (!id || !duration) return;

    // The server sets the end time from its own clock, so scoring never depends on this device's clock.
    mutate({
      id,
      startTimer: true,
      videoFinished: false,
    });
  }, [duration, id, mutate]);

  const handleEndTimerNow = useCallback(() => {
    if (!id) return;

    mutate({
      id,
      endTimerNow: true,
    });
  }, [id, mutate]);

  const handleNextQuestion = useCallback(() => {
    if (!id) return;

    if (opensBetting) {
      mutate({ id, bettingOpen: true, showRankings: false });

      return;
    }

    mutate({
      id,
      currentQuestion: nextQuestionId ?? null,
      currentQuestionEndTime: null,
      showAnswers: false,
      showRankings: false,
    });
  }, [id, mutate, nextQuestionId, opensBetting]);

  const handleShowRankings = useCallback(() => {
    if (!id) return;

    mutate({
      id,
      showRankings: true,
    });
  }, [id, mutate]);

  return {
    handleForceVideoAnswerFinished,
    handleForceVideoFinished,
    handleNextQuestion,
    handlePlayVideo,
    handleShowAnswers,
    handleShowRankings,
    handleStartTimer,
    handleEndTimerNow,
    isPending,
  };
};

export default useQuestionActions;
