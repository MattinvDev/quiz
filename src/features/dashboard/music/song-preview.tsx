'use client';

import { Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Song } from '@/types/music';

import AdminButton from '../ui/admin-button';

/** One shared audio element for the dashboard: playing a song stops the one before it. */
export const useSongPreview = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingId(null);
  }, []);

  const toggle = useCallback(
    (song: Pick<Song, 'id' | 'playUrl' | 'startSeconds'>) => {
      const wasPlaying = playingId === song.id;

      stop();

      if (wasPlaying) return;

      const audio = new Audio(song.playUrl);

      audio.addEventListener(
        'loadedmetadata',
        () => {
          if (song.startSeconds < audio.duration) audio.currentTime = song.startSeconds;
        },
        { once: true },
      );
      audio.addEventListener('ended', () => setPlayingId((id) => (id === song.id ? null : id)));
      audio.addEventListener('error', () => setPlayingId((id) => (id === song.id ? null : id)));
      audioRef.current = audio;
      setPlayingId(song.id);
      void audio.play().catch(() => setPlayingId(null));
    },
    [playingId, stop],
  );

  useEffect(() => () => audioRef.current?.pause(), []);

  return { playingId, toggle, stop };
};

export const PreviewButton = ({ playing, onClick }: { playing: boolean; onClick: () => void }) => {
  const t = useTranslations('admin.music');

  return (
    <AdminButton
      size="sm"
      variant={playing ? 'primary' : 'ghost'}
      icon={playing ? Pause : Play}
      iconOnly
      label={playing ? t('pause') : t('play')}
      onClick={onClick}
    />
  );
};
