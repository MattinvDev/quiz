import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import ScreenFrame from '@/features/quiz/components/server/components/screen-frame/screen-frame';
import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import QuizCountdown from '@/features/quiz/components/shared/quiz-countdown/quiz-countdown';
import { useQuizQuestionAnswers } from '@/features/quiz/hooks/use-answer';
import { useQuizServerUpdateSession } from '@/features/quiz/hooks/use-server';
import { useBem } from '@/shared/hooks/useBem';
import MediaPlayer from '@components/media-player/media-player';

import ScreenAnswer from './screen-answer';
import useFitText from './use-fit-text';

import './server-question.scss';

const COUNTDOWN_SONG_VOLUME = 0.4;
const COUNTDOWN_SONG_FADE_IN_SECONDS = 0.8;
const COUNTDOWN_SONG_FADE_OUT_SECONDS = 1.2;
const COUNTDOWN_SONG_FADE_OUT_THRESHOLD_SECONDS = 3;
const ANSWERS_POLL_MS = 2000;

/** Up to this many characters a question gets the large size, up to the next the medium size; longer is small. */
const QUESTION_LENGTHS = { large: 60, medium: 120 };
/** From this many characters in any answer, the answers get a full row each (Stage) or a wider column (Split). */
const LONG_ANSWER_LENGTH = 40;

const questionSize = (text = '') =>
  text.length <= QUESTION_LENGTHS.large ? 'large' : text.length <= QUESTION_LENGTHS.medium ? 'medium' : 'small';

const ServerQuestion = () => {
  const { bemClassName, bemClassNames } = useBem('screen-question');
  const t = useTranslations('quiz.screen');
  const tQuestion = useTranslations('quiz.question');
  const { serverSession, questions, clientSessions, music } = useQuizServerContext();
  const { mutate: updateSession } = useQuizServerUpdateSession();
  const bodyRef = useRef<HTMLDivElement>(null);

  const [didCountdownComplete, setDidCountdownComplete] = useState(false);

  const {
    id,
    currentQuestion,
    currentQuestionEndTime,
    showAnswers,
    videoPlaying,
    videoFinished,
    screenLayout = 'stage',
  } = serverSession ?? {};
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
    image,
  } = questions?.find(({ id: qId }) => qId === currentQuestion) ?? {};
  // A picture needs room beside the answers, so a question with one always uses the split layout.
  const layout = image ? 'split' : screenLayout;
  const nextImage = questions?.find(({ id: qId }) => qId === (currentQuestion ?? 0) + 1)?.image;

  // Load the next question's picture now, so it is there the moment that question shows.
  useEffect(() => {
    if (nextImage) new Image().src = nextImage;
  }, [nextImage]);

  const isTimerStarted = currentQuestionEndTime != undefined;
  const { data: clientAnswers, refetch: refetchAnswers } = useQuizQuestionAnswers(
    { serverSessionId: id ?? '', questionId: currentQuestion ?? 0 },
    !!id && !!currentQuestion && (isTimerStarted || !!showAnswers),
    showAnswers ? false : ANSWERS_POLL_MS,
  );

  // Polling stops at the reveal, so fetch once more: answers from the last two seconds must count in the votes.
  useEffect(() => {
    if (showAnswers) void refetchAnswers();
  }, [showAnswers, refetchAnswers]);

  const votesByIndex = useMemo(
    () =>
      (clientAnswers ?? []).reduce<Record<number, number>>((totals, { answerIndex }) => {
        totals[answerIndex] = (totals[answerIndex] ?? 0) + 1;

        return totals;
      }, {}),
    [clientAnswers],
  );
  const answeredCount = new Set((clientAnswers ?? []).map(({ clientId }) => clientId)).size;
  const voteTotal = clientAnswers?.length ?? 0;
  const winners = (clientSessions ?? []).filter((team) =>
    clientAnswers?.some(({ clientId, answerIndex }) => clientId === team.id && answerIndex === correctAnswerIndex),
  );

  const isVideoQuestion = type === QuestionEnum.Video;
  const isVideoActivelyPlaying = isVideoQuestion && !videoFinished && !!videoPlaying;
  const showQuestionContent =
    type === QuestionEnum.Abcd || (isVideoQuestion && (videoFinished || (isTimerStarted && !didCountdownComplete)));
  const showStartVideo = isVideoQuestion && !videoFinished && !isTimerStarted;
  const showEndVideo = isVideoQuestion && !videoFinished && didCountdownComplete;
  const hasLongAnswers = (answers ?? []).some((answer) => answer.length >= LONG_ANSWER_LENGTH);
  const isRevealed = !!showAnswers;

  useFitText(bodyRef, `${layout}|${image}|${text}|${answers?.join('|')}|${isRevealed}`);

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

  const countdown = isTimerStarted && !isRevealed && (
    <QuizCountdown
      endTime={currentQuestionEndTime}
      totalSeconds={duration}
      onComplete={() => setDidCountdownComplete(true)}
      withSong
      song={currentQuestion ? music?.questions[currentQuestion - 1] : null}
      songVolume={COUNTDOWN_SONG_VOLUME}
      songFadeInSeconds={COUNTDOWN_SONG_FADE_IN_SECONDS}
      songFadeOutSeconds={COUNTDOWN_SONG_FADE_OUT_SECONDS}
      songFadeOutThresholdSeconds={COUNTDOWN_SONG_FADE_OUT_THRESHOLD_SECONDS}
      withLastFiveSecondsCue
    />
  );
  const teamCount = clientSessions?.length ?? 0;
  const answeredText = t('answered', { count: answeredCount, total: teamCount });

  return (
    <ScreenFrame
      label={tQuestion('question-of', { number: currentQuestion ?? 1, total: questions?.length ?? 1 })}
      aside={
        (isTimerStarted || isRevealed) &&
        teamCount > 0 && (
          <span className="screen__pill">
            <span className="screen__dot" aria-hidden="true" />
            {answeredText}
          </span>
        )
      }
      freezeBackground={isVideoActivelyPlaying}
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, layout),
        bemClassName(null, 'with-image', !!image),
        bemClassName(null, 'long-answers', hasLongAnswers),
      )}>
      {showQuestionContent && !showEndVideo && (
        <div ref={bodyRef} className={bemClassName('body')}>
          <div className={bemClassName('side')}>
            <h1 className={bemClassNames(bemClassName('question'), bemClassName('question', questionSize(text)))}>
              {text}
            </h1>
            {image && (
              <div className={bemClassName('picture')}>
                {/* oxlint-disable-next-line nextjs/no-img-element -- private uploads behind our owner-only route or arbitrary links, not optimisable */}
                <img src={image} alt="" aria-hidden="true" className={bemClassName('picture-backdrop')} />
                {/* oxlint-disable-next-line nextjs/no-img-element -- private uploads behind our owner-only route or arbitrary links, not optimisable */}
                <img src={image} alt="" className={bemClassName('picture-image')} />
              </div>
            )}
            {layout === 'stage' && countdown}
            {layout === 'split' && (
              <div className={bemClassName('foot')}>
                {isRevealed ? (
                  <div className={bemClassName('winners')}>
                    <span className="screen__eyebrow">
                      {winners.length > 0 ? t('got-it-right') : t('nobody-right')}
                    </span>
                    {winners.length > 0 && (
                      <ul className="screen__chips">
                        {winners.map((team) => (
                          <li key={team.id} className="screen__chip">
                            <span className="screen__dot" aria-hidden="true" />
                            {team.name}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <>
                    {countdown}
                    {isTimerStarted && teamCount > 0 && (
                      <span className={bemClassName('answered')}>{answeredText}</span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          <ol className={bemClassName('answers')}>
            {answers?.map((answer, index) => (
              <ScreenAnswer
                key={index}
                text={answer}
                answerIndex={index}
                reveal={
                  isRevealed
                    ? {
                        correct: index === correctAnswerIndex,
                        votes: votesByIndex[index] ?? 0,
                        share: voteTotal > 0 ? (votesByIndex[index] ?? 0) / voteTotal : 0,
                      }
                    : undefined
                }
              />
            ))}
          </ol>
        </div>
      )}

      {showStartVideo && (
        <div className={bemClassName('video')}>
          <MediaPlayer
            thumbnailImgSrc={videoStartThumbnail ?? undefined}
            clip={videoStart ?? null}
            autoPlay={!!videoPlaying}
            onFinished={handleVideoFinished}
          />
        </div>
      )}
      {showEndVideo && (
        <div className={bemClassName('video')}>
          <MediaPlayer
            thumbnailImgSrc={videoEndThumbnail ?? undefined}
            clip={videoEnd ?? null}
            autoPlay={!!videoPlaying}
            onFinished={handleVideoAnswerFinished}
          />
        </div>
      )}
    </ScreenFrame>
  );
};

export default ServerQuestion;
