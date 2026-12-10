'use client';

import { MediaClip } from '@/types/quiz';
import VideoPlayer from '@components/video-player/video-player';
import YouTubePlayer from '@components/youtube-player/youtube-player';

type MediaPlayerProps = {
  clip: MediaClip | null;
  thumbnailImgSrc?: string;
  autoPlay?: boolean;
  onFinished?: () => void;
};

/** Plays a question clip with the player its source needs. */
const MediaPlayer = ({ clip, ...props }: MediaPlayerProps) => {
  if (!clip) return null;

  if (clip.provider === 'youtube') {
    return (
      <YouTubePlayer videoId={clip.videoId} startSeconds={clip.startSeconds} endSeconds={clip.endSeconds} {...props} />
    );
  }

  return <VideoPlayer src={clip.url} {...props} />;
};

export default MediaPlayer;
