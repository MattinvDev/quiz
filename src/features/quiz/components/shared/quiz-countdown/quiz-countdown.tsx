'use client';

import { parseISO } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { QUIZ_MUSIC } from '@/features/quiz/config/music';
import useCountdownSound from '@/features/quiz/hooks/use-countdown-sound';
import { useBem } from '@/shared/hooks/useBem';

import './quiz-countdown.scss';

const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const DEFAULT_SONG_FILE_PATHS = QUIZ_MUSIC.questionTracks;

type QuizCountdownProps = {
  endTime: string | null | undefined;
  /** Total duration of the question in seconds, used for the progress ring. */
  totalSeconds?: number;
  /** Called once when the countdown reaches zero. */
  onComplete?: () => void;
  /** Enable a subtle random timer song while the clock is running. */
  withSong?: boolean;
  /** Public file paths to possible timer songs (e.g. /assets/audio/quiz-timer/song.mp3). */
  songFilePaths?: string[];
  /** Target volume the song fades to while timer runs (0..1). */
  songVolume?: number;
  /** Fixed fade-in duration for song start; when omitted, duration scales with question length. */
  songFadeInSeconds?: number;
  /** Fixed fade-out duration; when omitted, duration scales with remaining time. */
  songFadeOutSeconds?: number;
  /** Start fade-out this many seconds before time-up; when omitted, it is derived from question duration. */
  songFadeOutThresholdSeconds?: number;
  /** Play a synthesized warning cue for the final 5 seconds. */
  withLastFiveSecondsCue?: boolean;
  /** Visual size of the countdown. 'default' is the large centered ring, 'compact' is a small pill for tight spaces. */
  size?: 'default' | 'compact';
};

const getSecondsLeft = (endTime: string): number => {
  const endTimeMs = parseISO(endTime).getTime();

  // Treat invalid dates as already expired so completion still triggers.
  if (Number.isNaN(endTimeMs)) {
    return 0;
  }

  const diff = Math.ceil((endTimeMs - Date.now()) / 1000);
  return Math.max(0, diff);
};

const QuizCountdown = ({
  endTime,
  totalSeconds,
  onComplete,
  withSong = false,
  songFilePaths = DEFAULT_SONG_FILE_PATHS,
  songVolume = 0.6,
  songFadeInSeconds,
  songFadeOutSeconds,
  songFadeOutThresholdSeconds,
  withLastFiveSecondsCue = false,
  size = 'default',
}: QuizCountdownProps) => {
  const { bemClassName, bemClassNames } = useBem('quiz-countdown');
  const t = useTranslations('quiz.countdown');

  const resolvedEndTime = endTime;
  const completionTriggeredRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const initialSecondsRef = useRef<number>(0);

  const [seconds, setSeconds] = useState<number>(() => {
    if (!resolvedEndTime) return 0;
    const s = getSecondsLeft(resolvedEndTime);
    initialSecondsRef.current = totalSeconds ?? s;
    return s;
  });

  const isTimeUp = seconds <= 0;
  const maxSeconds = totalSeconds ?? initialSecondsRef.current;
  const progress = maxSeconds > 0 ? seconds / maxSeconds : 0;
  const ringOffset = RING_CIRCUMFERENCE * (1 - progress);

  const isWarning = !isTimeUp && progress <= 0.4;
  const isCritical = !isTimeUp && (seconds <= 5 || progress <= 0.15);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useCountdownSound({
    endTime: resolvedEndTime,
    seconds,
    totalSeconds,
    withSong,
    songFilePaths,
    songVolume,
    songFadeInSeconds,
    songFadeOutSeconds,
    songFadeOutThresholdSeconds,
    withLastFiveSecondsCue,
  });

  const triggerComplete = () => {
    if (completionTriggeredRef.current) return;

    completionTriggeredRef.current = true;
    onCompleteRef.current?.();
  };

  useEffect(() => {
    if (!resolvedEndTime) {
      completionTriggeredRef.current = false;
      setSeconds(0);
      return;
    }

    completionTriggeredRef.current = false;

    const initialSeconds = getSecondsLeft(resolvedEndTime);
    initialSecondsRef.current = totalSeconds ?? initialSeconds;
    setSeconds(initialSeconds);

    // End time is already in the past: emit completion immediately.
    if (initialSeconds <= 0) {
      triggerComplete();
      return;
    }

    const interval = setInterval(() => {
      const remaining = getSecondsLeft(resolvedEndTime);
      setSeconds(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        triggerComplete();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [resolvedEndTime]);

  if (!resolvedEndTime) return <div></div>;

  return (
    <div
      className={bemClassNames([
        bemClassName(),
        bemClassName(null, 'compact', size === 'compact'),
        isWarning ? bemClassName(null, 'warning') : false,
        isCritical ? bemClassName(null, 'critical') : false,
      ])}>
      <div className={bemClassName('ring-wrapper')}>
        <svg className={bemClassName('ring-svg')} viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
          <circle className={bemClassName('ring-track')} cx="50" cy="50" r={RING_RADIUS} fill="none" strokeWidth="5" />
          <circle
            className={bemClassName('ring-progress')}
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={isTimeUp ? RING_CIRCUMFERENCE : ringOffset}
          />
        </svg>
        <div className={bemClassName('inner')}>
          <AnimatePresence mode="popLayout">
            {!isTimeUp ? (
              <motion.span
                key={seconds}
                className={bemClassName('number')}
                initial={{ opacity: 0, y: -14, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.7 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}>
                {seconds}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      {size !== 'compact' && (
        <span className={bemClassName('label')}>{isTimeUp ? t('time-is-up') : t('seconds-left')}</span>
      )}
    </div>
  );
};

export default QuizCountdown;
