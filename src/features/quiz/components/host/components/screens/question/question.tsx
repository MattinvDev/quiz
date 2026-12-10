import { parseISO } from 'date-fns';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useState } from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import { QuizThemeEnum } from '@/enums/quiz-theme';
import SimpleAnswers from '@/features/quiz/components/host/components/screens/question/simple-answers/simple-answers';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuestionHeader from '@/features/quiz/components/shared/question-header/question-header';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { useQuizQuestionAnswers } from '@/features/quiz/hooks/use-answer';
import { useBem } from '@/shared/hooks/useBem';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import Container from '@components/main/page/components/container';

import useQuestionActions from './use-question-actions';

import './question.scss';

const ANSWERS_POLL_INTERVAL_MS = 2000;

type QuestionProps = {
  questionId: number;
};

const Question = ({ questionId }: QuestionProps) => {
  const t = useTranslations('quiz.question.host');
  const { bemClassName } = useBem('question');
  const { questions, serverSession, clientSessions, isFinalQuestion } = useQuizHostContext();
  const { id, currentQuestionEndTime, showAnswers, videoPlaying, videoFinished } = serverSession ?? {};
  const question = questions?.find(({ id }) => id === questionId);
  const { text, answers, duration, correctAnswerIndex, type } = question ?? {};
  const nextQuestionIndex = questions?.findIndex(({ id: qId }) => qId === questionId) ?? -1;
  const nextQuestion = questions?.[nextQuestionIndex + 1];

  const {
    handleForceVideoAnswerFinished,
    handleForceVideoFinished,
    handleNextQuestion,
    handlePlayVideo,
    handleShowAnswers,
    handleShowRankings,
    handleStartTimer,
    handleEndTimerNow,
    isPending,
  } = useQuestionActions({
    id,
    duration,
    nextQuestionId: nextQuestion?.id,
    videoFinished,
  });

  const [countdownCompleted, setCountdownCompleted] = useState(false);
  const [hasAutoEnded, setHasAutoEnded] = useState(false);
  const [isConfirmingSkip, setIsConfirmingSkip] = useState(false);

  useEffect(() => {
    setIsConfirmingSkip(false);
  }, [questionId, videoPlaying, videoFinished, currentQuestionEndTime]);

  useEffect(() => {
    setCountdownCompleted(false);
    setHasAutoEnded(false);
  }, [currentQuestionEndTime]);

  const hasTimePassed = (() => {
    if (!currentQuestionEndTime) return false;

    const endMs = parseISO(currentQuestionEndTime).getTime();
    if (Number.isNaN(endMs)) return true;

    return endMs <= Date.now();
  })();

  const hasCompleted = countdownCompleted || hasTimePassed;

  const isTimerRunning = !!currentQuestionEndTime && !hasCompleted;
  const isVideoQuestion = type === QuestionEnum.Video;
  const isAbcdQuestion = type === QuestionEnum.Abcd;
  const shouldShowCountdown = isTimerRunning;
  const shouldShowCompletedActions = hasCompleted;
  const shouldShowVideoPreviewButton = isVideoQuestion && !videoPlaying && !videoFinished;
  const shouldShowSkipVideoButton = isVideoQuestion && !!videoPlaying && !videoFinished;
  const shouldShowStartTimerButton = (isVideoQuestion && videoFinished) || isAbcdQuestion;
  const shouldShowPlayAnswerButton = isVideoQuestion && currentQuestionEndTime != undefined;

  const answersPayload = useMemo(() => ({ serverSessionId: id ?? '', questionId }), [id, questionId]);

  // Only poll for answers while the timer is actually running, so we can end it early once
  // every team has answered instead of making everyone wait out the full duration.
  const { data: currentQuestionAnswers } = useQuizQuestionAnswers(
    answersPayload,
    isTimerRunning && !!id,
    isTimerRunning ? ANSWERS_POLL_INTERVAL_MS : false,
  );

  const totalTeamCount = clientSessions?.length ?? 0;
  const hasEveryoneAnswered =
    isTimerRunning && totalTeamCount > 0 && (currentQuestionAnswers?.length ?? 0) >= totalTeamCount;

  useEffect(() => {
    if (!hasEveryoneAnswered || hasAutoEnded) return;

    setHasAutoEnded(true);
    handleEndTimerNow();
  }, [hasEveryoneAnswered, hasAutoEnded, handleEndTimerNow]);

  const renderNextQuestionButton = () => (
    <Button type="button" variant={Variant.Glass} onClick={handleNextQuestion} disabled={isPending || !nextQuestion}>
      {t('next-question')}
    </Button>
  );

  const renderRankingButton = () => (
    <Button type="button" variant={Variant.Glass} onClick={handleShowRankings} disabled={isPending}>
      {isFinalQuestion ? t('show-podium') : t('show-rankings')}
    </Button>
  );

  const renderShowAnswersButton = () => (
    <Button
      type="button"
      variant={Variant.Glass}
      onClick={handleShowAnswers}
      disabled={isPending || showAnswers === true}>
      {t('show-answers')}
    </Button>
  );

  const renderPlayAnswerButton = () => (
    <Button
      type="button"
      variant={Variant.Glass}
      onClick={handlePlayVideo}
      disabled={isPending || showAnswers === true}>
      {t('play-answer')}
    </Button>
  );

  const renderPlayVideoButton = () => (
    <Button type="button" variant={Variant.Glass} onClick={handlePlayVideo} disabled={isPending || isTimerRunning}>
      {t('play-video')}
    </Button>
  );

  const renderSkipVideoButton = () => {
    if (!isConfirmingSkip) {
      return (
        <Button type="button" variant={Variant.Glass} onClick={() => setIsConfirmingSkip(true)} disabled={isPending}>
          {t('skip-video')}
        </Button>
      );
    }

    return (
      <>
        <Button
          type="button"
          variant={Variant.Glass}
          onClick={() => {
            setIsConfirmingSkip(false);
            (hasCompleted ? handleForceVideoAnswerFinished : handleForceVideoFinished)();
          }}
          disabled={isPending}>
          {t('skip-video-confirm')}
        </Button>
        <Button type="button" variant={Variant.Glass} onClick={() => setIsConfirmingSkip(false)}>
          {t('skip-video-cancel')}
        </Button>
      </>
    );
  };

  const renderStartTimerButton = () => (
    <Button type="button" variant={Variant.Glass} onClick={handleStartTimer} disabled={isPending || isTimerRunning}>
      {t('start-timer')}
    </Button>
  );

  const renderCompletedActions = () => {
    if (showAnswers) {
      return (
        <>
          {renderNextQuestionButton()}
          {renderRankingButton()}
        </>
      );
    }

    return (
      <>
        {shouldShowPlayAnswerButton ? !videoPlaying && renderPlayAnswerButton() : renderShowAnswersButton()}
        {shouldShowSkipVideoButton && renderSkipVideoButton()}
      </>
    );
  };

  const renderPendingActions = () => (
    <>
      {shouldShowVideoPreviewButton && renderPlayVideoButton()}
      {shouldShowSkipVideoButton && renderSkipVideoButton()}
      {shouldShowStartTimerButton && renderStartTimerButton()}
    </>
  );

  return (
    <QuizPage theme={QuizThemeEnum.Yellow}>
      <Container>
        <div className={bemClassName()}>
          <QuestionHeader indicationNr={questionId} text={text} />
          <SimpleAnswers answers={answers} correctAnswerIndex={correctAnswerIndex} readOnly />
          <div className={bemClassName('host-actions')}>
            {shouldShowCountdown ? (
              <div className={bemClassName('question-information-block')}>
                <QuizCountdown
                  endTime={currentQuestionEndTime}
                  totalSeconds={duration}
                  onComplete={() => setCountdownCompleted(true)}
                />
              </div>
            ) : (
              <div className={bemClassName('question-information-block')}>
                {shouldShowCompletedActions ? renderCompletedActions() : renderPendingActions()}
              </div>
            )}
          </div>
        </div>
      </Container>
    </QuizPage>
  );
};

export default Question;
