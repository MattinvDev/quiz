import { useTranslations } from 'next-intl';
import React from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import { QuizThemeEnum } from '@/enums/quiz-theme';
import Answers from '@/features/quiz/components/client/components/screens/question/answers/answers';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuestionHeader from '@/features/quiz/components/shared/question-header/question-header';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';

import './question.scss';

type QuestionProps = {
  questionId: number;
};

const Question = ({ questionId }: QuestionProps) => {
  const { bemClassName } = useBem('question');
  const t = useTranslations('quiz.question');
  const { questions, serverSession, clientSession } = useQuizClientContext();
  const currentQuestion = questions?.find(({ id }) => id === questionId);
  const { text, translations, type } = currentQuestion ?? {};
  const { currentQuestionEndTime, videoFinished, currentCorrectAnswerIndex } = serverSession ?? {};

  if (currentQuestion === undefined) return null;

  const language = clientSession?.language;
  const localizedText = (language && translations?.[language]?.text) || text;
  const shouldShowQuestionContent =
    (type === QuestionEnum.Video && currentQuestionEndTime != undefined) ||
    (type === QuestionEnum.Video && currentQuestionEndTime == undefined && videoFinished) ||
    type === QuestionEnum.Abcd;
  const questionHeaderText = shouldShowQuestionContent ? localizedText : t('look-at-screen');

  return (
    <QuizPage theme={QuizThemeEnum.Yellow}>
      <Container>
        <div className={bemClassName()}>
          <QuestionHeader indicationNr={questionId} text={questionHeaderText} />
          {shouldShowQuestionContent && ( // Players only learn the correct answer through the session, once it is revealed.
            <Answers
              key={currentQuestion.id}
              {...currentQuestion}
              correctAnswerIndex={currentCorrectAnswerIndex ?? -1}
            />
          )}
        </div>
      </Container>
    </QuizPage>
  );
};

export default Question;
