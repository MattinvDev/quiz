'use client';

import { useCallback, useEffect, useRef } from 'react';

import type { ScreenSong } from '@/types/music';

import { createSongAudio } from './song-audio';

type QuizScreenMusicProps = {
  /** The song this screen plays (from the game's music); nothing plays without one. */
  song?: ScreenSong | null;
  songVolume?: number;
  songFadeInSeconds?: number;
  songFadeOutSeconds?: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const QuizScreenMusic = ({
  song: screenSong,
  songVolume = 0.18,
  songFadeInSeconds = 0.8,
  songFadeOutSeconds = 0.4,
}: QuizScreenMusicProps) => {
  const songRef = useRef<HTMLAudioElement | null>(null);
  const songFadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSongFadeInterval = useCallback(() => {
    if (!songFadeIntervalRef.current) return;

    clearInterval(songFadeIntervalRef.current);
    songFadeIntervalRef.current = null;
  }, []);

  const disposeSong = useCallback(() => {
    clearSongFadeInterval();

    const song = songRef.current;

    if (!song) return;

    song.pause();
    song.currentTime = 0;
    songRef.current = null;
  }, [clearSongFadeInterval]);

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

  const songUrl = screenSong?.url;
  const songStartSeconds = screenSong?.startSeconds ?? 0;

  useEffect(() => {
    if (!songUrl) {
      disposeSong();
      return;
    }

    disposeSong();

    const song = createSongAudio(songUrl, songStartSeconds);
    songRef.current = song;

    const play = () => {
      void song.play().catch(() => undefined);
    };

    song.addEventListener('canplay', play, { once: true });
    play();

    fadeSongTo(clamp(songVolume, 0, 1), songFadeInSeconds);

    return () => {
      fadeSongTo(0, songFadeOutSeconds, () => {
        disposeSong();
      });
    };
  }, [disposeSong, fadeSongTo, songFadeInSeconds, songFadeOutSeconds, songStartSeconds, songUrl, songVolume]);

  return null;
};

export default QuizScreenMusic;
