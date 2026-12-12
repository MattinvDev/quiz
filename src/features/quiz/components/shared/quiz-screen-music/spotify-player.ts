'use client';

import { apiRequest } from '@/lib/api/client';
import { spotifyTokenSchema } from '@/types/integrations';

/**
 * The big screen's Spotify player: one Web Playback SDK device per page, with the owner's account, that songs are
 * started on through the Web API. Only one song plays at a time; `ScreenSongPlayer` (see `song-audio.ts`) uses this.
 * Needs Spotify Premium, and (like any audio) a click or key press on the page before the browser lets it make sound.
 */

type SdkPlayer = {
  connect: () => Promise<boolean>;
  addListener: (event: string, callback: (payload: { device_id?: string; message?: string }) => void) => void;
  setVolume: (volume: number) => Promise<void>;
  pause: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  getCurrentState: () => Promise<{ paused: boolean; position: number } | null>;
  activateElement?: () => Promise<void>;
};

type SpotifySdk = {
  Player: new (options: {
    name: string;
    getOAuthToken: (callback: (token: string) => void) => void;
    volume: number;
  }) => SdkPlayer;
};

declare global {
  interface Window {
    Spotify?: SpotifySdk;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
const API = 'https://api.spotify.com/v1';
/** Checks this often whether Spotify's repeat jumped back to 0:00, to skip the intro again. */
const LOOP_CHECK_MS = 1000;

let token: { accessToken: string; expiresAt: number } | null = null;
let device: Promise<{ player: SdkPlayer; deviceId: string }> | null = null;
let loopTimer: ReturnType<typeof setInterval> | null = null;

const getAccessToken = async () => {
  if (!token || token.expiresAt < Date.now() + 30_000) {
    token = await apiRequest('/api/integrations/spotify/token', spotifyTokenSchema);
  }

  return token.accessToken;
};

const loadSdk = () =>
  new Promise<SpotifySdk>((resolve) => {
    if (window.Spotify) {
      resolve(window.Spotify);
      return;
    }

    window.onSpotifyWebPlaybackSDKReady = () => window.Spotify && resolve(window.Spotify);

    if (!document.querySelector(`script[src="${SDK_URL}"]`)) {
      const script = document.createElement('script');

      script.src = SDK_URL;
      script.async = true;
      document.head.append(script);
    }
  });

/**
 * Loads the SDK and connects the player, once; the big screen calls this as soon as it knows a Spotify song is coming,
 * so the first song starts without delay. A failure (no Premium, expired connection) is logged and retried next time.
 */
export const prepareSpotify = () => {
  device ??= (async () => {
    const Spotify = await loadSdk();
    const player = new Spotify.Player({
      name: 'Quizzy Battles big screen',
      getOAuthToken: (callback) => void getAccessToken().then(callback),
      volume: 0,
    });
    const deviceId = await new Promise<string>((resolve, reject) => {
      player.addListener('ready', ({ device_id }) => device_id && resolve(device_id));

      for (const error of ['initialization_error', 'authentication_error', 'account_error']) {
        player.addListener(error, ({ message }) => reject(new Error(`Spotify ${error}: ${message ?? ''}`)));
      }

      void player.connect();
    });
    // Browsers only allow sound after the user interacted with the page; the SDK needs to hear about that moment.
    const activate = () => void player.activateElement?.();

    window.addEventListener('pointerdown', activate, { once: true });
    window.addEventListener('keydown', activate, { once: true });

    return { player, deviceId };
  })();

  device.catch((error: unknown) => {
    console.warn('The Spotify player is not available', error);
    device = null;
  });

  return device;
};

const putPlayer = async (path: string, body?: unknown) => {
  const response = await fetch(`${API}/me/player${path}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${await getAccessToken()}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok && response.status !== 204) throw new Error(`Spotify answered with status ${response.status}.`);
};

const stopLoopCheck = () => {
  if (loopTimer) clearInterval(loopTimer);
  loopTimer = null;
};

/**
 * Plays the track on the big screen's device from `startMs`, silent until `setSpotifyVolume`, repeating. Spotify's
 * repeat starts over at 0:00, so a check jumps back to `startMs` to skip the intro each time round. `isCurrent` is
 * asked after the (slow) setup, so a song that was already replaced doesn't start after all.
 */
export const playSpotifyTrack = async (trackId: string, startMs: number, isCurrent: () => boolean) => {
  const { player, deviceId } = await prepareSpotify();

  if (!isCurrent()) return;

  stopLoopCheck();
  await player.setVolume(0);
  await putPlayer(`/play?device_id=${deviceId}`, { uris: [`spotify:track:${trackId}`], position_ms: startMs });
  await putPlayer(`/repeat?state=track&device_id=${deviceId}`);

  if (startMs > 0) {
    loopTimer = setInterval(() => {
      void player.getCurrentState().then((state) => {
        if (state && !state.paused && state.position < startMs - 2000) void player.seek(startMs);
      });
    }, LOOP_CHECK_MS);
  }
};

export const setSpotifyVolume = (volume: number) => {
  void device?.then(({ player }) => player.setVolume(Math.min(1, Math.max(0, volume)))).catch(() => undefined);
};

export const pauseSpotify = () => {
  stopLoopCheck();
  void device?.then(({ player }) => player.pause()).catch(() => undefined);
};
