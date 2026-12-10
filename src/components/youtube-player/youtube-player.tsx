'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import { loadYouTubeApi } from './youtube-api';

import '../video-player/video-player.scss';

type YouTubePlayerProps = {
  videoId: string;
  /** Play only this part of the video, so one upload can hold both the question and the answer clip. */
  startSeconds?: number;
  endSeconds?: number;
  thumbnailImgSrc?: string;
  autoPlay?: boolean;
  onFinished?: () => void;
};

/** Plays a YouTube clip in YouTube's own embedded player and reports when it ends. */
const YouTubePlayer = ({
  videoId,
  startSeconds,
  endSeconds,
  thumbnailImgSrc,
  autoPlay = false,
  onFinished,
}: YouTubePlayerProps) => {
  const { bemClassName } = useBem('video-player');
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onFinishedRef = useRef(onFinished);
  const [playPressedFor, setPlayPressedFor] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const started = autoPlay || playPressedFor === videoId;

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    const mount = mountRef.current;

    if (!started || !mount) return;

    let player: { destroy: () => void } | undefined;
    let cancelled = false;
    const target = document.createElement('div');

    mount.replaceChildren(target);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;

        player = new YT.Player(target, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            ...(startSeconds !== undefined ? { start: startSeconds } : {}),
            ...(endSeconds !== undefined ? { end: endSeconds } : {}),
          },
          events: {
            onReady: ({ target: ready }) => ready.playVideo(),
            // Browsers block autoplay with sound; start muted, the controls can unmute.
            onAutoplayBlocked: ({ target: blocked }) => {
              blocked.mute();
              blocked.playVideo();
            },
            onStateChange: ({ data }) => {
              if (data === YT.PlayerState.ENDED) onFinishedRef.current?.();
            },
          },
        });
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : String(loadError)));

    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, [started, videoId, startSeconds, endSeconds]);

  return (
    <div className={bemClassName()} style={{ backgroundColor: '#000' }}>
      <AnimatePresence>
        {!started && (
          <motion.button
            type="button"
            onClick={() => setPlayPressedFor(videoId)}
            className={bemClassName('thumbnail')}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: 'easeInOut' }}>
            {thumbnailImgSrc && (
              // oxlint-disable-next-line nextjs/no-img-element -- thumbnails are arbitrary URLs, not optimisable
              <img src={thumbnailImgSrc} alt="" className={bemClassName('thumbnail-image')} />
            )}
            <div className={bemClassName('thumbnail-button')}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-label="Play">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
      {error && <p role="alert">{error}</p>}
      <div ref={mountRef} className={bemClassName('youtube')} />
    </div>
  );
};

export default YouTubePlayer;
