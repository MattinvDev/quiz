import { MonitorPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import PlayerLayout from '@/features/join/player-layout';
import useQuizClientContext from '@/features/quiz/components/client/context/use-quiz-client-context';
import { useBem } from '@/shared/hooks/useBem';

import Answers from './answers/answers';

import './question.scss';

type QuestionProps = {
  /** The question's number in the quiz, starting at 1. */
  questionId: number;
};

const Question = ({ questionId }: QuestionProps) => {
  const { bemClassName } = useBem('player-question');
  const t = useTranslations('quiz.question');
  const { questions, serverSession, clientSession } = useQuizClientContext();
  const currentQuestion = questions?.find(({ id }) => id === questionId);
  const { text, translations, type } = currentQuestion ?? {};
  const { currentQuestionEndTime, videoFinished, currentCorrectAnswerIndex } = serverSession ?? {};

  if (currentQuestion === undefined) return null;

  const language = clientSession?.language;
  const localizedText = (language && translations?.[language]?.text) || text;
  // A video question stays hidden until its clip has played or the host starts the timer.
  const shouldShowQuestionContent =
    type === QuestionEnum.Abcd || currentQuestionEndTime != undefined || Boolean(videoFinished);

  return (
    <PlayerLayout
      title={serverSession?.quizTitle}
      logoLink={false}
      mainClassName={bemClassName()}
      aside={clientSession?.name && <span className="player__team">{clientSession.name}</span>}>
      <p className="player__eyebrow">
        {questions?.length ? t('question-of', { number: questionId, total: questions.length }) : null}
      </p>
      {shouldShowQuestionContent ? (
        <>
          <h1 className={bemClassName('title')}>{localizedText}</h1>
          {/* Players only learn the correct answer through the session, once it is revealed. */}
          <Answers key={currentQuestion.id} {...currentQuestion} correctAnswerIndex={currentCorrectAnswerIndex ?? -1} />
        </>
      ) : (
        <div className={`player__card ${bemClassName('watch')}`}>
          <MonitorPlay aria-hidden="true" />
          <h1 className={bemClassName('title')}>{t('watch-title')}</h1>
          <p>{t('watch-text')}</p>
        </div>
      )}
    </PlayerLayout>
  );
};

export default Question;
