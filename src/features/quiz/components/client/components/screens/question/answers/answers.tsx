import { Check, Hourglass, Lightbulb, Lock, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useReducer } from 'react';

import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { useQuizSubmitAnswer } from '@/features/quiz/hooks/use-answer';
import { useBem } from '@/shared/hooks/useBem';
import { Question } from '@/types/quiz';
import ErrorState from '@components/error-state/ErrorState';

import PlayerAnswer from './player-answer';
import { answersReducer, initialAnswersState } from './utils/answers-reducer';
import { getAnswerState, getAnswerViewState, getLocalizedAnswers } from './utils/get-answer-view-state';
import { getFunFact } from './utils/get-fun-fact';

import './answers.scss';

export type QuizAnswersProps = Question;

const Answers = ({ id, answers, translations, correctAnswerIndex, duration }: QuizAnswersProps) => {
  const { bemClassName, bemClassNames } = useBem('player-answers');
  const t = useTranslations('quiz.answers');
  const tFunFact = useTranslations('quiz.answers.fun-facts');
  const [{ selectedAnswer, answerSent, didCountdownComplete, didAssistedSubmit, funFact }, dispatch] = useReducer(
    answersReducer,
    initialAnswersState,
  );
  const {
    clientId,
    clientSession,
    serverSession,
    currentQuestionAnswers,
    clientSessions,
    isCurrentQuestionAnswersReadyForReveal,
  } = useQuizClientContext();
  const { id: serverSessionId, showAnswers, currentQuestionEndTime } = serverSession ?? {};
  const isTimerStarted = currentQuestionEndTime != undefined;
  const {
    mutate: submitAnswer,
    isError: isSubmitError,
    error: submitError,
    variables: submittedAnswer,
  } = useQuizSubmitAnswer();
  const localizedAnswers = getLocalizedAnswers({ language: clientSession?.language, answers, translations });
  const {
    hasQuestionExpired,
    shouldShowCountdown,
    hasSelectedAnswer,
    hasTimedOutWithoutAnswer,
    canShowSubmit,
    canSelectAnswer,
    isAnswerEvaluated,
    isCorrectAnswer,
    shouldShowSubmittedConfirmation,
    shouldShowAssistedSubmitMessage,
    shouldShowQuestionFeedback,
  } = getAnswerViewState({
    currentQuestionEndTime,
    showAnswers,
    didCountdownComplete,
    selectedAnswer,
    answerSent,
    didAssistedSubmit,
    correctAnswerIndex,
  });

  const submitSelectedAnswer = useCallback(
    (answerIndex: number, assisted = false) => {
      if (clientId === undefined || serverSessionId === undefined) {
        return;
      }

      // The server works out the score and seconds used from its own clock.
      submitAnswer({ clientId: clientId, serverSessionId, answerIndex, questionId: id });
      dispatch({ type: 'mark-answer-sent', payload: { assisted } });
    },
    [clientId, id, serverSessionId, submitAnswer],
  );

  useEffect(() => {
    dispatch({ type: 'reset-question' });
  }, [id]);

  // Restore a previously submitted answer for this question, e.g. after a page refresh.
  useEffect(() => {
    if (selectedAnswer !== undefined || answerSent || clientId === undefined) {
      return;
    }

    const previouslySubmittedAnswer = currentQuestionAnswers?.find(
      (answer) => answer.questionId === id && answer.clientId === clientId,
    );

    if (!previouslySubmittedAnswer) {
      return;
    }

    dispatch({ type: 'select-answer', payload: previouslySubmittedAnswer.answerIndex });
    dispatch({ type: 'mark-answer-sent' });
  }, [answerSent, clientId, currentQuestionAnswers, id, selectedAnswer]);

  // Pick a random fun fact about this team's answer compared to the others once the reveal
  // happens, e.g. "you and Team X had the same answer!". Computed once per question so it
  // doesn't keep re-randomizing while `currentQuestionAnswers`/`clientSessions` refetch. Waits for
  // `isCurrentQuestionAnswersReadyForReveal` so it uses the final, freshly-refetched set of
  // answers rather than the near-empty snapshot fetched when the question started.
  useEffect(() => {
    if (!showAnswers || !isCurrentQuestionAnswersReadyForReveal || funFact !== undefined || clientId === undefined) {
      return;
    }

    if (!isAnswerEvaluated && !hasTimedOutWithoutAnswer) {
      return;
    }

    const nextFunFact = getFunFact({
      clientId: clientId,
      correctAnswerIndex,
      selectedAnswer,
      hasTimedOutWithoutAnswer,
      currentQuestionAnswers,
      clientSessions,
    });

    dispatch({ type: 'set-fun-fact', payload: nextFunFact ?? null });
  }, [
    clientId,
    clientSessions,
    correctAnswerIndex,
    currentQuestionAnswers,
    funFact,
    hasTimedOutWithoutAnswer,
    isAnswerEvaluated,
    isCurrentQuestionAnswersReadyForReveal,
    selectedAnswer,
    showAnswers,
  ]);

  useEffect(() => {
    if (
      !currentQuestionEndTime ||
      showAnswers ||
      answerSent ||
      selectedAnswer === undefined ||
      clientId === undefined ||
      serverSessionId === undefined ||
      (!didCountdownComplete && !hasQuestionExpired)
    ) {
      return;
    }

    submitSelectedAnswer(selectedAnswer, true);
  }, [
    answerSent,
    clientId,
    currentQuestionEndTime,
    didCountdownComplete,
    hasQuestionExpired,
    selectedAnswer,
    serverSessionId,
    showAnswers,
    submitSelectedAnswer,
  ]);

  if (!localizedAnswers?.length || clientId === undefined || serverSessionId === undefined) {
    return null;
  }

  const handleSubmitAnswer = () => {
    if (answerSent || selectedAnswer === undefined) {
      return;
    }

    submitSelectedAnswer(selectedAnswer);
  };

  const resultTitle = hasTimedOutWithoutAnswer
    ? t('too-late-title')
    : isCorrectAnswer
      ? t('correct-title')
      : t('wrong-title');
  const resultText = hasTimedOutWithoutAnswer
    ? showAnswers
      ? t('too-late-with-answers')
      : t('too-late')
    : isCorrectAnswer
      ? t('correct')
      : t('wrong');
  const isResultShown = hasTimedOutWithoutAnswer || isAnswerEvaluated;
  const isGoodResult = isAnswerEvaluated && isCorrectAnswer;
  const resultTone = hasTimedOutWithoutAnswer ? 'slow' : isGoodResult ? 'good' : 'bad';
  const ResultIcon = hasTimedOutWithoutAnswer ? Hourglass : isGoodResult ? Check : X;

  return (
    <>
      {isTimerStarted && (
        <div className={bemClassName('list')}>
          {localizedAnswers.map((answer: string, index: number) => (
            <PlayerAnswer
              key={index}
              text={answer}
              answerIndex={index}
              state={getAnswerState({
                index,
                showAnswers,
                correctAnswerIndex,
                selectedAnswer,
                hasTimedOutWithoutAnswer,
                hasQuestionExpired,
                didCountdownComplete,
              })}
              onClick={canSelectAnswer ? () => dispatch({ type: 'select-answer', payload: index }) : undefined}
            />
          ))}
        </div>
      )}
      {(isSubmitError || shouldShowQuestionFeedback) && (
        <div className={bemClassName('dock')}>
          {isSubmitError && (
            <ErrorState
              error={submitError}
              onRetry={submittedAnswer ? () => submitAnswer(submittedAnswer) : undefined}
              compact
            />
          )}
          {(shouldShowCountdown || canShowSubmit) && (
            <div className={bemClassName('bar')}>
              {shouldShowCountdown && (
                <QuizCountdown
                  endTime={currentQuestionEndTime}
                  totalSeconds={duration}
                  onComplete={() => dispatch({ type: 'mark-countdown-complete' })}
                  size="compact"
                />
              )}
              {canShowSubmit && !answerSent && (
                <button
                  type="button"
                  className="player__button"
                  disabled={!hasSelectedAnswer}
                  onClick={handleSubmitAnswer}>
                  {t('submit')}
                </button>
              )}
              {shouldShowSubmittedConfirmation && <Status>{t('submitted')}</Status>}
            </div>
          )}
          {shouldShowSubmittedConfirmation && !shouldShowCountdown && !canShowSubmit && (
            <div className={bemClassName('bar')}>
              <Status>{shouldShowAssistedSubmitMessage ? t('assisted-submit') : t('submitted')}</Status>
            </div>
          )}
          {isResultShown && (
            <output className={bemClassNames(bemClassName('result'), bemClassName('result', resultTone))}>
              <span className={bemClassName('result-head')}>
                <span className={bemClassName('result-icon')} aria-hidden="true">
                  <ResultIcon strokeWidth={3} />
                </span>
                <span className={bemClassName('result-copy')}>
                  <strong>{resultTitle}</strong>
                  <span className={bemClassName('result-text')}>{resultText}</span>
                </span>
                {showAnswers && <span className={bemClassName('score')}>{isGoodResult ? '+1' : '+0'}</span>}
              </span>
              {showAnswers && funFact && (
                <span className={bemClassName('fun-fact')}>
                  <Lightbulb className={bemClassName('fun-fact-icon')} aria-hidden="true" />
                  {tFunFact(funFact.key, funFact.values)}
                </span>
              )}
            </output>
          )}
        </div>
      )}
    </>
  );
};

/** An outlined pill with a lock in the place of the submit button: "Answer locked in". */
const Status = ({ children }: { children: React.ReactNode }) => (
  <output className="player-answers__status">
    <Lock className="player-answers__status-icon" aria-hidden="true" strokeWidth={2.5} />
    {children}
  </output>
);

export default Answers;
