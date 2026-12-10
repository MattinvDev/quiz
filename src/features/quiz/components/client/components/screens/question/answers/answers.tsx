import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useReducer } from 'react';

import Answer from '@/features/quiz/components/client/components/screens/question/answers/answer';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { useQuizSubmitAnswer } from '@/features/quiz/hooks/use-answer';
import { useBem } from '@/shared/hooks/useBem';
import { Question } from '@/types/quiz';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import ErrorState from '@components/error-state/ErrorState';

import { answersReducer, initialAnswersState } from './utils/answers-reducer';
import { getAnswerState, getAnswerViewState, getLocalizedAnswers } from './utils/get-answer-view-state';
import { getFunFact } from './utils/get-fun-fact';

import './answers.scss';

export type QuizAnswersProps = Question;

const Answers = ({ id, answers, translations, correctAnswerIndex, duration }: QuizAnswersProps) => {
  const { bemClassName, bemClassNames } = useBem('quiz-answers');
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
    hasQuestionInformation,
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

  return (
    <>
      <div
        className={bemClassNames(
          bemClassName(),
          bemClassName(null, 'has-question-information', hasQuestionInformation),
        )}>
        {isTimerStarted && (
          <div className={bemClassName('list')}>
            {localizedAnswers.map((answer: string, index: number) => (
              <Answer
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
      </div>
      <div className={bemClassName('question-information')}>
        {isSubmitError && (
          <ErrorState
            error={submitError}
            onRetry={submittedAnswer ? () => submitAnswer(submittedAnswer) : undefined}
            compact
          />
        )}
        {shouldShowQuestionFeedback && (
          <div className={bemClassName('question-information-block')}>
            {shouldShowSubmittedConfirmation && <div className={bemClassName('result-message')}>{t('submitted')}</div>}
            {hasTimedOutWithoutAnswer && (
              <div className={bemClassName('result-message')}>
                {showAnswers ? t('too-late-with-answers') : t('too-late')}

                {showAnswers && (
                  <div className={bemClassNames(bemClassName('score'), bemClassName('score', 'wrong'))}>+0 pts</div>
                )}
              </div>
            )}
            {isAnswerEvaluated && !hasTimedOutWithoutAnswer && (
              <div className={bemClassName('result-message')}>
                <span>{isCorrectAnswer ? t('correct') : t('wrong')}</span>
                <div
                  className={bemClassNames(
                    bemClassName('score'),
                    bemClassName('score', isCorrectAnswer ? 'correct' : 'wrong'),
                  )}>
                  {isCorrectAnswer ? '+1 pt' : '+0 pts'}
                </div>
              </div>
            )}
            {(shouldShowCountdown || canShowSubmit) && (
              <div className={bemClassName('countdown-row')}>
                {shouldShowCountdown && (
                  <QuizCountdown
                    endTime={currentQuestionEndTime}
                    totalSeconds={duration}
                    onComplete={() => dispatch({ type: 'mark-countdown-complete' })}
                    size="compact"
                  />
                )}
                {canShowSubmit && !answerSent && (
                  <Button variant={Variant.Glass} disabled={!hasSelectedAnswer} onClick={handleSubmitAnswer}>
                    {answerSent ? t('submitted') : t('submit')}
                  </Button>
                )}
              </div>
            )}
            {shouldShowAssistedSubmitMessage && (
              <div className={bemClassName('result-message')}>{t('assisted-submit')}</div>
            )}
            {showAnswers && funFact && (
              <div className={bemClassName('fun-fact')}>{tFunFact(funFact.key, funFact.values)}</div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default Answers;
