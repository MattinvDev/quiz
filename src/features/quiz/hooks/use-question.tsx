import { useQuery } from '@tanstack/react-query';

import { getQuestions } from '@/features/quiz/services/quiz-service';
import { Question } from '@/types/quiz';

const useQuestion = (serverSessionId?: string) => {
  return useQuery<Question[]>({
    queryKey: ['quizQuestions', serverSessionId],
    queryFn: () => getQuestions(serverSessionId as string),
    enabled: !!serverSessionId,
  });
};

export { useQuestion };
