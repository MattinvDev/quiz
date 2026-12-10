import { AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import { QuizThemeEnum } from '@/enums/quiz-theme';
import Answer from '@/features/quiz/components/server/components/screens/server-question/answer';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import { useQuizQuestionAnswers } from '@/features/quiz/hooks/use-answer';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { useBem } from '@/shared/hooks/useBem';
import Container from '@components/main/page/components/container';
import MediaPlayer from '@components/media-player/media-player';
import TextBlock from '@components/text-block/text-block';

import './server-question.scss';

const COUNTDOWN_SONG_VOLUME = 0.4;
const COUNTDOWN_SONG_FADE_IN_SECONDS = 0.8;
const COUNTDOWN_SONG_FADE_OUT_SECONDS = 1.2;
const COUNTDOWN_SONG_FADE_OUT_THRESHOLD_SECONDS = 3;

const ServerQuestion = () => {
  const { bemClassName } = useBem('server-question');
  const t = useTranslations('quiz.question');
  const { serverSession, questions } = useQuizServerContext();
  const { mutate: updateSession } = useQuizServerUpdateSession();

  const [didCountdownComplete, setDidCountdownComplete] = useState(false);

  const { id, currentQuestion, currentQuestionEndTime, showAnswers, videoPlaying, videoFinished } = serverSession ?? {};
  const {
    type,
    text,
    answers,
    duration,
    correctAnswerIndex,
    videoStart,
    videoEnd,
    videoStartThumbnail,
    videoEndThumbnail,
  } = questions?.find(({ id: qId }) => qId === currentQuestion) ?? {};

  const { data: clientAnswers } = useQuizQuestionAnswers(
    { serverSessionId: id ?? '', questionId: currentQuestion ?? 0 },
    typeof showAnswers === 'boolean' ? showAnswers : false,
  );

  const answerTotalsByIndex = useMemo(
    () =>
      (clientAnswers ?? []).reduce<Record<number, number>>((totals, { answerIndex }) => {
        totals[answerIndex] = (totals[answerIndex] ?? 0) + 1;

        return totals;
      }, {}),
    [clientAnswers],
  );

  const isVideoQuestion = type === QuestionEnum.Video;
  const isVideoActivelyPlaying = isVideoQuestion && !videoFinished && !!videoPlaying;
  const showQuestionContent =
    type === QuestionEnum.Abcd ||
    (isVideoQuestion && (videoFinished || (currentQuestionEndTime != undefined && !didCountdownComplete)));

  const handleVideoFinished = () => {
    if (!id || videoFinished) return;

    updateSession({ id, videoFinished: true, videoPlaying: false });
  };

  const handleVideoAnswerFinished = () => {
    if (!id || videoFinished) return;

    updateSession({ id, videoFinished: true, videoPlaying: false, showAnswers: true });
  };

  // Reset in every case EXCEPT when an already-running timer is merely nudged to a new end time
  // (truthy -> truthy), e.g. the host ending it early once everyone has answered — resetting
  // there would clobber the `true` that QuizCountdown's own `onComplete` may have just set in the
  // same commit, causing the start video to briefly render alongside the answer video.
  const previousCurrentQuestionEndTimeRef = useRef(currentQuestionEndTime);

  useEffect(() => {
    const previousCurrentQuestionEndTime = previousCurrentQuestionEndTimeRef.current;
    previousCurrentQuestionEndTimeRef.current = currentQuestionEndTime;

    if (previousCurrentQuestionEndTime && currentQuestionEndTime) {
      return;
    }

    setDidCountdownComplete(false);
  }, [currentQuestionEndTime]);

  return (
    <QuizPage theme={QuizThemeEnum.Yellow} freezeBackground={isVideoActivelyPlaying}>
      <Container>
        <div className={bemClassName()}>
          <TextBlock
            title={showQuestionContent ? text : t('question', { indicationNr: currentQuestion ?? '?' })}
            subtitle={showQuestionContent ? t('question', { indicationNr: currentQuestion ?? '?' }) : undefined}
            centered
            titleAs="h2"
          />
        </div>
      </Container>
      {showQuestionContent && (
        <>
          <div className={bemClassName('content')}>
            <AnimatePresence>
              {answers?.map((answer, index) => (
                <Answer
                  key={answer}
                  answer={answer}
                  answerIndex={index}
                  correctAnswerIndex={correctAnswerIndex}
                  totalAnswers={answerTotalsByIndex[index] ?? 0}
                />
              ))}
            </AnimatePresence>
          </div>
          <div className={bemClassName('countdown-wrapper')}>
            <QuizCountdown
              endTime={currentQuestionEndTime}
              totalSeconds={duration}
              onComplete={() => setDidCountdownComplete(true)}
              withSong
              songFilePaths={QUIZ_MUSIC.questionTracks}
              songVolume={COUNTDOWN_SONG_VOLUME}
              songFadeInSeconds={COUNTDOWN_SONG_FADE_IN_SECONDS}
              songFadeOutSeconds={COUNTDOWN_SONG_FADE_OUT_SECONDS}
              songFadeOutThresholdSeconds={COUNTDOWN_SONG_FADE_OUT_THRESHOLD_SECONDS}
              withLastFiveSecondsCue
            />
          </div>
        </>
      )}

      {isVideoQuestion && !videoFinished && currentQuestionEndTime == undefined && (
        <div className={bemClassName('video')}>
          <MediaPlayer
            thumbnailImgSrc={videoStartThumbnail ?? undefined}
            clip={videoStart ?? null}
            autoPlay={!!videoPlaying}
            onFinished={handleVideoFinished}
          />
        </div>
      )}
      {isVideoQuestion && !videoFinished && didCountdownComplete && (
        <div className={bemClassName('video')}>
          <MediaPlayer
            thumbnailImgSrc={videoEndThumbnail ?? undefined}
            clip={videoEnd ?? null}
            autoPlay={!!videoPlaying}
            onFinished={handleVideoAnswerFinished}
          />
        </div>
      )}
    </QuizPage>
  );
};

export default ServerQuestion;
