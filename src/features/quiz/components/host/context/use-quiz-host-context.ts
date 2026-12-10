import { useContext } from 'react';

import QuizHostContext from '@/features/quiz/components/host/context/quiz-host-context';

const useQuizHostContext = () => useContext(QuizHostContext);

export default useQuizHostContext;
