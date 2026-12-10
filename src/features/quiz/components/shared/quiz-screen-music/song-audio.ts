/**
 * A muted, looping audio element for a screen song that starts (and loops back to) `startSeconds`, so a slow intro
 * is skipped every time round. The caller fades the volume in and plays it.
 */
export const createSongAudio = (url: string, startSeconds: number) => {
  const song = new Audio(url);

  song.preload = 'auto';
  song.volume = 0;

  if (startSeconds > 0) {
    song.addEventListener(
      'loadedmetadata',
      () => {
        if (startSeconds < song.duration) song.currentTime = startSeconds;
      },
      { once: true },
    );
    song.addEventListener('ended', () => {
      song.currentTime = startSeconds < song.duration ? startSeconds : 0;
      void song.play().catch(() => undefined);
    });
  } else {
    song.loop = true;
  }

  return song;
};
