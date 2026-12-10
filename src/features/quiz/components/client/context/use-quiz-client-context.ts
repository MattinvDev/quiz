import { useContext } from 'react';

import QuizClientContext from '@/features/quiz/components/client/context/quiz-client-context';

const useQuizClientContext = () => useContext(QuizClientContext);

export default useQuizClientContext;
