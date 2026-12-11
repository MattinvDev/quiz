import { parseISO } from 'date-fns';
import { ArrowRight, Check, Clapperboard, Eye, FastForward, Play, Timer, Trophy, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useState } from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import HostShell from '@/features/quiz/components/host/components/host-shell/host-shell';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { endingSteps, hasFinalWager, hasPlotTwists } from '@/features/quiz/utils/ending';
import { useBem } from '@/shared/hooks/useBem';

import useQuestionActions from './use-question-actions';

import './question.scss';

type QuestionProps = {
  questionId: number;
};

type Step = 'video' | 'timer' | 'reveal' | 'ranking';

const Question = ({ questionId }: QuestionProps) => {
  const t = useTranslations('quiz.question.host');
  const tPanel = useTranslations('quiz.host-panel');
  const tWager = useTranslations('quiz.wager');
  const tTwists = useTranslations('quiz.plot-twists');
  const { mutate: updateSession, isPending: isEnding } = useQuizServerUpdateSession();
  const { bemClassName, bemClassNames } = useBem('host-question');
  const { questions, serverSession, clientSessions, isFinalQuestion, currentAnswers } = useQuizHostContext();
  const { id, currentQuestionEndTime, showAnswers, videoPlaying, videoFinished } = serverSession ?? {};
  const question = questions?.find(({ id }) => id === questionId);
  const { text, answers, duration, correctAnswerIndex, type } = question ?? {};
  const questionIndex = questions?.findIndex(({ id: qId }) => qId === questionId) ?? -1;
  const nextQuestion = questions?.[questionIndex + 1];
  const opensBetting = hasFinalWager(serverSession) && questionIndex + 2 === questions?.length;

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
    opensBetting,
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
  const canPlayVideo = isVideoQuestion && !videoPlaying && !videoFinished;
  const isVideoRunning = isVideoQuestion && !!videoPlaying && !videoFinished;
  const canStartTimer = (isVideoQuestion && videoFinished) || type === QuestionEnum.Abcd;
  const hasAnswerVideo = isVideoQuestion && currentQuestionEndTime != undefined;

  // End the timer early once every team has answered, instead of making everyone wait out the full duration.
  const teamCount = clientSessions?.length ?? 0;
  const answeredCount = new Set(currentAnswers?.map(({ clientId }) => clientId)).size;
  const hasEveryoneAnswered = isTimerRunning && teamCount > 0 && answeredCount >= teamCount;

  useEffect(() => {
    if (!hasEveryoneAnswered || hasAutoEnded) return;

    setHasAutoEnded(true);
    handleEndTimerNow();
  }, [hasEveryoneAnswered, hasAutoEnded, handleEndTimerNow]);

  const votesByIndex = useMemo(
    () =>
      (currentAnswers ?? []).reduce<Record<number, number>>((totals, { answerIndex }) => {
        totals[answerIndex] = (totals[answerIndex] ?? 0) + 1;

        return totals;
      }, {}),
    [currentAnswers],
  );

  const steps: Step[] = isVideoQuestion ? ['video', 'timer', 'reveal', 'ranking'] : ['timer', 'reveal', 'ranking'];
  const currentStep: Step = showAnswers
    ? 'ranking'
    : hasCompleted
      ? 'reveal'
      : currentQuestionEndTime || !isVideoQuestion || videoFinished
        ? 'timer'
        : 'video';
  const currentStepIndex = steps.indexOf(currentStep);

  const skipVideo = isVideoRunning && (
    <div className="host__row">
      {isConfirmingSkip ? (
        <>
          <button
            type="button"
            className="host__danger"
            disabled={isPending}
            onClick={() => {
              setIsConfirmingSkip(false);
              (hasCompleted ? handleForceVideoAnswerFinished : handleForceVideoFinished)();
            }}>
            {t('skip-video-confirm')}
          </button>
          <button type="button" className="host__secondary" onClick={() => setIsConfirmingSkip(false)}>
            {t('skip-video-cancel')}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="host__secondary"
          onClick={() => setIsConfirmingSkip(true)}
          disabled={isPending}>
          <FastForward aria-hidden="true" />
          {t('skip-video')}
        </button>
      )}
    </div>
  );

  const renderActions = () => {
    if (showAnswers) {
      // After the last question: the plot twists, then the podium with the final scores (or the podium at once).
      return isFinalQuestion || !nextQuestion ? (
        <button
          type="button"
          className="host__go"
          onClick={() =>
            serverSession && updateSession({ id: serverSession.id, ...endingSteps(serverSession).start() })
          }
          disabled={isPending || isEnding || !serverSession}>
          {hasPlotTwists(serverSession) ? <Zap aria-hidden="true" /> : <Trophy aria-hidden="true" />}
          {hasPlotTwists(serverSession) ? tTwists('start') : t('show-podium')}
        </button>
      ) : (
        <>
          <button type="button" className="host__go" onClick={handleNextQuestion} disabled={isPending}>
            {opensBetting ? tWager('host-open') : t('next-question')}
            <ArrowRight aria-hidden="true" />
          </button>
          <button type="button" className="host__secondary" onClick={handleShowRankings} disabled={isPending}>
            {t('show-rankings')}
          </button>
        </>
      );
    }

    if (isTimerRunning) {
      return (
        <div className={bemClassName('running')}>
          <QuizCountdown
            endTime={currentQuestionEndTime}
            totalSeconds={duration}
            onComplete={() => setCountdownCompleted(true)}
            size="compact"
          />
          <button type="button" className="host__secondary" onClick={handleEndTimerNow} disabled={isPending}>
            {tPanel('end-timer')}
          </button>
        </div>
      );
    }

    if (hasCompleted) {
      return (
        <>
          {hasAnswerVideo ? (
            !videoPlaying && (
              <button type="button" className="host__go" onClick={handlePlayVideo} disabled={isPending}>
                <Clapperboard aria-hidden="true" />
                {t('play-answer')}
              </button>
            )
          ) : (
            <button type="button" className="host__go" onClick={handleShowAnswers} disabled={isPending}>
              <Eye aria-hidden="true" />
              {t('show-answers')}
            </button>
          )}
          {isVideoRunning && <p className="host__muted">{tPanel('video-playing')}</p>}
          {skipVideo}
        </>
      );
    }

    return (
      <>
        {canPlayVideo && (
          <button type="button" className="host__go" onClick={handlePlayVideo} disabled={isPending}>
            <Play aria-hidden="true" />
            {t('play-video')}
          </button>
        )}
        {isVideoRunning && <p className="host__muted">{tPanel('video-playing')}</p>}
        {skipVideo}
        {canStartTimer && (
          <button type="button" className="host__go" onClick={handleStartTimer} disabled={isPending}>
            <Timer aria-hidden="true" />
            {tPanel('start-timer', { count: duration ?? 0 })}
          </button>
        )}
      </>
    );
  };

  if (!question) return null;

  return (
    <HostShell
      eyebrow={tPanel('question-meta', {
        number: questionId,
        total: questions?.length ?? 0,
        type: tPanel(isVideoQuestion ? 'type-video' : 'type-abcd'),
        seconds: duration ?? 0,
      })}
      title={text}
      actions={renderActions()}>
      <ol className={bemClassName('steps')} aria-label={tPanel('steps')}>
        {steps.map((step, index) => (
          <li
            key={step}
            className={bemClassNames(
              bemClassName('step'),
              bemClassName('step', 'done', index < currentStepIndex),
              bemClassName('step', 'current', index === currentStepIndex),
            )}
            aria-current={index === currentStepIndex ? 'step' : undefined}>
            {tPanel(`step-${step}`)}
          </li>
        ))}
      </ol>
      <ol className={bemClassName('answers')}>
        {answers?.map((answer, index) => {
          const isCorrect = index === correctAnswerIndex;
          // Until the reveal, the host's screen may be seen by players: only a tiny dot marks the right answer.
          const isRevealedCorrect = !!showAnswers && isCorrect;

          return (
            <li
              key={index}
              className={bemClassNames(
                bemClassName('answer'),
                bemClassName('answer', 'correct', isRevealedCorrect),
                bemClassName('answer', 'other', !!showAnswers && !isCorrect),
              )}>
              <span className={bemClassName('letter')}>
                {isRevealedCorrect ? <Check aria-hidden="true" /> : String.fromCharCode(65 + index)}
                {isCorrect && !showAnswers && (
                  <span className={bemClassName('hint')}>
                    <span className="sr-only">{tPanel('correct')}</span>
                  </span>
                )}
              </span>
              <span className={bemClassName('text')}>{answer}</span>
              <span className={bemClassName('meta')}>
                {showAnswers && tPanel('votes', { count: votesByIndex[index] ?? 0 })}
              </span>
            </li>
          );
        })}
      </ol>
    </HostShell>
  );
};

export default Question;
