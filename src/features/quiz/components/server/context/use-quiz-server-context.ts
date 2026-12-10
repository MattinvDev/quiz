import { useContext } from 'react';

import QuizServerContext from '@/features/quiz/components/server/context/quiz-server-context';

const useQuizServerContext = () => useContext(QuizServerContext);

export default useQuizServerContext;
