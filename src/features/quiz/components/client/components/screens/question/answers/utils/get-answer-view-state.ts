import { differenceInSeconds, parseISO } from 'date-fns';

import { QuizAnswerState } from '@/enums/quiz-answer-state';
import { Question } from '@/types/quiz';

export type GetLocalizedAnswersProps = {
  /** The team's content language. */
  language?: string | null;
  answers: string[];
  translations: Question['translations'];
};

export type GetAnswerViewStateProps = {
  currentQuestionEndTime?: string | null;
  showAnswers?: boolean | null;
  didCountdownComplete: boolean;
  selectedAnswer?: number;
  answerSent: boolean;
  didAssistedSubmit: boolean;
  correctAnswerIndex: number;
};

export type GetAnswerStateProps = {
  index: number;
  showAnswers?: boolean | null;
  correctAnswerIndex: number;
  selectedAnswer?: number;
  hasTimedOutWithoutAnswer: boolean;
  hasQuestionExpired: boolean;
  didCountdownComplete: boolean;
};

export const getElapsedSeconds = (endTime: string, duration = 0): number => {
  const remainingSeconds = Math.max(0, differenceInSeconds(parseISO(endTime), new Date()));

  return Math.max(0, duration - remainingSeconds);
};

export const getHasQuestionExpired = (currentQuestionEndTime?: string | null): boolean => {
  return !!currentQuestionEndTime && differenceInSeconds(parseISO(currentQuestionEndTime), new Date()) <= 0;
};

export const getLocalizedAnswers = ({ language, answers, translations }: GetLocalizedAnswersProps): string[] => {
  const localized = language ? translations[language]?.answers : undefined;

  return localized?.length ? localized : answers;
};

export const getAnswerViewState = ({
  currentQuestionEndTime,
  showAnswers,
  didCountdownComplete,
  selectedAnswer,
  answerSent,
  didAssistedSubmit,
  correctAnswerIndex,
}: GetAnswerViewStateProps) => {
  const hasQuestionExpired = getHasQuestionExpired(currentQuestionEndTime);
  const shouldShowCountdown = !!currentQuestionEndTime && !showAnswers && !didCountdownComplete && !hasQuestionExpired;
  const hasSelectedAnswer = selectedAnswer !== undefined;
  const hasTimedOutWithoutAnswer = (didCountdownComplete || hasQuestionExpired) && !hasSelectedAnswer;
  const canShowSubmit = !!currentQuestionEndTime && !showAnswers && !hasQuestionExpired && !didCountdownComplete;
  const canSelectAnswer =
    !showAnswers && !hasTimedOutWithoutAnswer && !answerSent && !hasQuestionExpired && !didCountdownComplete;
  const isAnswerEvaluated = !!showAnswers && hasSelectedAnswer;
  const isCorrectAnswer = isAnswerEvaluated && selectedAnswer === correctAnswerIndex;
  const shouldShowSubmittedConfirmation = answerSent && !showAnswers;
  const shouldShowAssistedSubmitMessage =
    didAssistedSubmit && !showAnswers && !!currentQuestionEndTime && (didCountdownComplete || hasQuestionExpired);
  const hasQuestionInformation =
    canShowSubmit ||
    shouldShowSubmittedConfirmation ||
    hasTimedOutWithoutAnswer ||
    isAnswerEvaluated ||
    shouldShowCountdown ||
    shouldShowAssistedSubmitMessage;
  const shouldShowQuestionFeedback =
    shouldShowSubmittedConfirmation ||
    hasTimedOutWithoutAnswer ||
    (isAnswerEvaluated && !hasTimedOutWithoutAnswer) ||
    shouldShowCountdown ||
    shouldShowAssistedSubmitMessage;

  return {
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
  };
};

export const getAnswerState = ({
  index,
  showAnswers,
  correctAnswerIndex,
  selectedAnswer,
  hasTimedOutWithoutAnswer,
  hasQuestionExpired,
  didCountdownComplete,
}: GetAnswerStateProps): QuizAnswerState => {
  if (showAnswers) {
    if (index === correctAnswerIndex) return QuizAnswerState.Correct;
    if (index === selectedAnswer) return hasTimedOutWithoutAnswer ? QuizAnswerState.TooLate : QuizAnswerState.Wrong;

    return QuizAnswerState.ReadOnly;
  }

  if (index === selectedAnswer) return QuizAnswerState.Selected;

  if (hasQuestionExpired || didCountdownComplete) {
    return QuizAnswerState.ReadOnly;
  }

  return QuizAnswerState.Default;
};
