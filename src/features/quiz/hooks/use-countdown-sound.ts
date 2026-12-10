import { useCallback, useEffect, useRef } from 'react';

import { createSongAudio } from '@/features/quiz/components/shared/quiz-screen-music/song-audio';
import type { ScreenSong } from '@/types/music';

type UseQuizCountdownSoundParams = {
  endTime: string | null | undefined;
  seconds: number;
  totalSeconds?: number;
  withSong: boolean;
  /** The question's song, picked by the server for this game. */
  song: ScreenSong | null | undefined;
  songVolume: number;
  songFadeInSeconds?: number;
  songFadeOutSeconds?: number;
  songFadeOutThresholdSeconds?: number;
  withLastFiveSecondsCue: boolean;
};

// De-duplicate warning cues across quick remounts in the same second.
let lastPlayedCueKey: string | null = null;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const useCountdownSound = ({
  endTime,
  seconds,
  totalSeconds,
  withSong,
  song: screenSong,
  songVolume,
  songFadeInSeconds,
  songFadeOutSeconds,
  songFadeOutThresholdSeconds,
  withLastFiveSecondsCue,
}: UseQuizCountdownSoundParams) => {
  const songRef = useRef<HTMLAudioElement | null>(null);
  const songFadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shouldFadeOutSongRef = useRef(false);
  const cueAudioContextRef = useRef<AudioContext | null>(null);
  const lastCueSecondRef = useRef<number | null>(null);
  const initialSecondsRef = useRef<number>(0);

  const songUrl = screenSong?.url;
  const songStartSeconds = screenSong?.startSeconds ?? 0;

  const clearSongFadeInterval = useCallback(() => {
    if (!songFadeIntervalRef.current) return;

    clearInterval(songFadeIntervalRef.current);
    songFadeIntervalRef.current = null;
  }, []);

  const fadeSongTo = useCallback(
    (targetVolume: number, durationSeconds: number, onDone?: () => void) => {
      const song = songRef.current;

      if (!song) {
        onDone?.();
        return;
      }

      clearSongFadeInterval();

      const startVolume = song.volume;
      const safeDurationSeconds = Math.max(0.05, durationSeconds);
      const startTime = Date.now();

      songFadeIntervalRef.current = setInterval(() => {
        const elapsedSeconds = (Date.now() - startTime) / 1000;
        const progress = Math.min(1, elapsedSeconds / safeDurationSeconds);
        song.volume = startVolume + (targetVolume - startVolume) * progress;

        if (progress >= 1) {
          clearSongFadeInterval();
          onDone?.();
        }
      }, 50);
    },
    [clearSongFadeInterval],
  );

  const disposeSong = useCallback(() => {
    clearSongFadeInterval();

    const song = songRef.current;

    if (!song) return;

    song.pause();
    song.currentTime = 0;
    songRef.current = null;
    shouldFadeOutSongRef.current = false;
  }, [clearSongFadeInterval]);

  const stopSong = useCallback(
    (fadeSeconds = 0.25) => {
      const song = songRef.current;

      if (!song) return;

      fadeSongTo(0, fadeSeconds, () => {
        disposeSong();
      });
    },
    [disposeSong, fadeSongTo],
  );

  const startSong = useCallback(
    (maxDurationSeconds: number) => {
      if (songRef.current || !songUrl) return;

      const song = createSongAudio(songUrl, songStartSeconds);

      songRef.current = song;
      shouldFadeOutSongRef.current = false;

      const play = () => {
        void song.play().catch(() => undefined);
      };

      song.addEventListener('canplay', play, { once: true });
      play();

      const fadeInSeconds = songFadeInSeconds ?? Math.min(1.25, Math.max(0.2, maxDurationSeconds * 0.12));
      fadeSongTo(clamp(songVolume, 0, 1), fadeInSeconds);
    },
    [fadeSongTo, songFadeInSeconds, songStartSeconds, songUrl, songVolume],
  );

  const getCueAudioContext = useCallback(() => {
    if (cueAudioContextRef.current) return cueAudioContextRef.current;

    if (typeof window === 'undefined') return null;

    const AudioContextClass =
      window.AudioContext ??
      (
        window as Window & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;

    if (!AudioContextClass) return null;

    const context = new AudioContextClass();
    cueAudioContextRef.current = context;

    return context;
  }, []);

  const playLastSecondsCue = useCallback(
    (secondsLeft: number) => {
      const cueContext = getCueAudioContext();

      if (!cueContext) return;

      if (cueContext.state === 'suspended') {
        void cueContext.resume().catch(() => undefined);
      }

      const isFinalSecond = secondsLeft === 1;
      const now = cueContext.currentTime;
      const oscillator = cueContext.createOscillator();
      const gain = cueContext.createGain();

      oscillator.type = 'square';
      oscillator.frequency.value = isFinalSecond ? 1318.51 : 987.77;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(isFinalSecond ? 0.24 : 0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinalSecond ? 0.35 : 0.22));

      oscillator.connect(gain);
      gain.connect(cueContext.destination);

      oscillator.start(now);
      oscillator.stop(now + (isFinalSecond ? 0.36 : 0.24));
    },
    [getCueAudioContext],
  );

  useEffect(() => {
    if (!endTime) {
      initialSecondsRef.current = 0;
      return;
    }

    const endTimeMs = Date.parse(endTime);

    if (Number.isNaN(endTimeMs)) {
      initialSecondsRef.current = 0;
      return;
    }

    initialSecondsRef.current = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
  }, [endTime]);

  useEffect(
    () => () => {
      disposeSong();
      void cueAudioContextRef.current?.close().catch(() => undefined);
      cueAudioContextRef.current = null;
    },
    [disposeSong],
  );

  useEffect(() => {
    if (!withSong) {
      stopSong();
      return;
    }

    if (!endTime) {
      stopSong();
      return;
    }

    const endTimeMs = Date.parse(endTime);

    if (Number.isNaN(endTimeMs)) {
      stopSong();
      return;
    }

    const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));

    if (remaining <= 0) {
      stopSong();
      return;
    }

    disposeSong();
    startSong(totalSeconds ?? remaining);
  }, [disposeSong, endTime, startSong, stopSong, totalSeconds, withSong]);

  useEffect(() => {
    if (!withSong || !songRef.current) return;

    const maxDuration = totalSeconds ?? initialSecondsRef.current;
    const fadeOutThreshold = songFadeOutThresholdSeconds ?? Math.min(4, Math.max(1, Math.round(maxDuration * 0.25)));

    if (!shouldFadeOutSongRef.current && seconds <= fadeOutThreshold && seconds > 0) {
      const fadeOutSeconds = songFadeOutSeconds ?? Math.min(2, Math.max(0.35, seconds * 0.45));

      shouldFadeOutSongRef.current = true;
      fadeSongTo(0, fadeOutSeconds);
    }

    if (seconds <= 0) {
      stopSong(0.2);
    }
  }, [fadeSongTo, seconds, songFadeOutSeconds, songFadeOutThresholdSeconds, stopSong, totalSeconds, withSong]);

  useEffect(() => {
    if (!withLastFiveSecondsCue || !endTime) {
      lastCueSecondRef.current = null;
      return;
    }

    if (seconds > 5 || seconds <= 0) {
      lastCueSecondRef.current = null;
      return;
    }

    if (lastCueSecondRef.current === seconds) return;

    const cueKey = `${endTime}:${seconds}`;

    if (lastPlayedCueKey === cueKey) return;

    lastCueSecondRef.current = seconds;
    lastPlayedCueKey = cueKey;
    playLastSecondsCue(seconds);
  }, [endTime, playLastSecondsCue, seconds, withLastFiveSecondsCue]);
};

export default useCountdownSound;
