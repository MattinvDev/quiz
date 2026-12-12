import type { ScreenSong } from '@/types/music';

import { pauseSpotify, playSpotifyTrack, setSpotifyVolume } from './spotify-player';

/**
 * A screen song as the music hooks drive it: set `volume` (0..1) to fade, `play()` to start, `stop()` to end it. It
 * starts silent, at the song's `startSeconds`, and loops back there, so a slow intro is skipped every time round.
 */
export type ScreenSongPlayer = {
  volume: number;
  play: () => void;
  stop: () => void;
};

/** An audio file in the browser's own audio element. */
const createAudioSong = (url: string, startSeconds: number): ScreenSongPlayer => {
  const song = new Audio(url);
  const play = () => void song.play().catch(() => undefined);

  song.preload = 'auto';
  song.volume = 0;
  song.addEventListener('canplay', play, { once: true });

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
      play();
    });
  } else {
    song.loop = true;
  }

  return {
    get volume() {
      return song.volume;
    },
    set volume(value) {
      song.volume = value;
    },
    play,
    stop: () => {
      song.pause();
      song.currentTime = 0;
    },
  };
};

/** The song that owns the Spotify player; a newer song takes it over, and an older one's fades and stop do nothing. */
let spotifyOwner: symbol | null = null;

/** A Spotify track in the big screen's Spotify player (see `spotify-player.ts`). */
const createSpotifySong = (trackId: string, startSeconds: number): ScreenSongPlayer => {
  const owner = Symbol(trackId);
  const isCurrent = () => spotifyOwner === owner;
  let volume = 0;

  return {
    get volume() {
      return volume;
    },
    set volume(value) {
      volume = value;
      if (isCurrent()) setSpotifyVolume(value);
    },
    play: () => {
      spotifyOwner = owner;
      // The fade may already be under way by the time Spotify plays; catch up to where it is.
      void playSpotifyTrack(trackId, startSeconds * 1000, isCurrent)
        .then(() => isCurrent() && setSpotifyVolume(volume))
        .catch((error: unknown) => console.warn('Could not play the Spotify song', error));
    },
    stop: () => {
      if (!isCurrent()) return;

      spotifyOwner = null;
      pauseSpotify();
    },
  };
};

export const createScreenSongPlayer = (song: ScreenSong): ScreenSongPlayer =>
  song.provider === 'spotify'
    ? createSpotifySong(song.trackId, song.startSeconds)
    : createAudioSong(song.url, song.startSeconds);
