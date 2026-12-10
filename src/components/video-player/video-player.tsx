'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './video-player.scss';

type VideoPlayerProps = {
  /** MP4/WebM file or HLS playlist (`.m3u8`). */
  src?: string | null;
  thumbnailImgSrc?: string;
  autoPlay?: boolean;
  onFinished?: () => void;
};

const isHls = (src: string) => /\.m3u8($|\?)/i.test(src);

/** Plays a question clip; shows the thumbnail with a play button until playback starts. */
const VideoPlayer = ({ src, thumbnailImgSrc, autoPlay = false, onFinished }: VideoPlayerProps) => {
  const { bemClassName } = useBem('video-player');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  // Per source, so a new clip starts fresh: the viewer pressed play, or autoplay was blocked by the browser.
  const [playPressedFor, setPlayPressedFor] = useState<string | null>(null);
  const [autoplayBlockedFor, setAutoplayBlockedFor] = useState<string | null>(null);
  const started = !!src && (playPressedFor === src || (autoPlay && autoplayBlockedFor !== src));

  useEffect(() => {
    const video = videoRef.current;

    if (!started || !src || !video) return;

    // Try with sound; if the browser blocks autoplay, start muted (one click on the controls unmutes).
    const play = () => {
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {
          video.muted = false;
          setPlayPressedFor(null);
          setAutoplayBlockedFor(src);
        });
      });
    };

    if (isHls(src) && Hls.isSupported()) {
      const hls = new Hls({ autoStartLoad: false, capLevelToPlayerSize: true });

      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        // Start loading explicitly and jump to the first playable moment: Jellyfin's streams have a container time
        // offset, and letting hls.js start on its own skipped the first ~10 seconds.
        hls.startLoad(0);
        video.addEventListener(
          'canplay',
          () => {
            if (video.seekable.length > 0 && video.seekable.start(0) > 0) video.currentTime = video.seekable.start(0);
            play();
          },
          { once: true },
        );
      });

      return () => hls.destroy();
    }

    video.src = src;
    video.addEventListener('loadedmetadata', play, { once: true });

    return () => video.removeEventListener('loadedmetadata', play);
  }, [started, src]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    const releaseWakeLock = () => {
      void wakeLockRef.current?.release().catch(() => undefined);
      wakeLockRef.current = null;
    };
    const handlePlay = () => {
      if ('wakeLock' in navigator) {
        navigator.wakeLock
          .request('screen')
          .then((lock) => (wakeLockRef.current = lock))
          .catch(() => undefined);
      }
    };
    const handleEnded = () => {
      releaseWakeLock();
      onFinished?.();
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', releaseWakeLock);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', releaseWakeLock);
      video.removeEventListener('ended', handleEnded);
      releaseWakeLock();
    };
  }, [onFinished]);

  return (
    <div className={bemClassName()} style={{ backgroundColor: '#000' }}>
      <AnimatePresence>
        {!started && (
          <motion.button
            type="button"
            onClick={() => setPlayPressedFor(src ?? null)}
            className={bemClassName('thumbnail')}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: 'easeInOut' }}>
            {thumbnailImgSrc && (
              // oxlint-disable-next-line nextjs/no-img-element -- thumbnails are arbitrary user URLs, not optimisable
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

      <motion.video
        className={bemClassName('player')}
        ref={videoRef}
        controls
        playsInline
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, ease: 'easeInOut' }}
      />
    </div>
  );
};

export default VideoPlayer;
