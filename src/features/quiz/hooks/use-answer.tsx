import { useMutation, useQuery } from '@tanstack/react-query';

import { getAnswers, postAnswer } from '@/features/quiz/services/quiz-service';
import { Answer, AnswerPost, AnswersGet } from '@/types/quiz';

/** An answer a team actually gave (the API also lists "no answer" rows, recorded when answers are revealed). */
export type SubmittedAnswer = Answer & { answerIndex: number };

const isSubmitted = (answer: Answer): answer is SubmittedAnswer => answer.answerIndex !== null;

const useQuizSubmitAnswer = () => {
  return useMutation({
    mutationFn: (answer: AnswerPost & { serverSessionId: string }) => postAnswer(answer),
  });
};

const useQuizQuestionAnswers = (payload: AnswersGet, enabled: boolean, refetchInterval: number | false = false) => {
  return useQuery<Answer[], Error, SubmittedAnswer[]>({
    queryKey: ['getQuestionAnswers', payload],
    queryFn: () => getAnswers(payload),
    select: (answers) => answers.filter(isSubmitted),
    enabled,
    // Only poll while explicitly requested (e.g. while a question's countdown is running).
    refetchInterval: enabled ? refetchInterval : false,
    refetchIntervalInBackground: true,
  });
};

export { useQuizSubmitAnswer, useQuizQuestionAnswers };
