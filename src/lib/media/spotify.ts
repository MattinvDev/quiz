import 'server-only';
import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { integrations, type SpotifyConfig } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import { decryptSecret, encryptSecret } from '@/lib/crypto/secrets';
import { env } from '@/lib/env';
import type { SpotifyTrack } from '@/types/integrations';

const ACCOUNTS = 'https://accounts.spotify.com';
const API = 'https://api.spotify.com/v1';
const TIMEOUT_MS = 10_000;
/** How long the connect link stays valid. */
const STATE_TTL_MS = 10 * 60 * 1000;
/** A cached access token is refreshed this long before Spotify says it runs out. */
const EXPIRY_MARGIN_MS = 60 * 1000;

/** Playing in the browser (Web Playback SDK) and starting songs on it (Web API), plus who the account is. */
const SCOPES = ['streaming', 'user-read-email', 'user-read-private', 'user-modify-playback-state'];

/** Spotify track ids are 22 base62 characters. */
export const SPOTIFY_TRACK_ID = /^[0-9A-Za-z]{22}$/;

export const spotifyEnabled = () => !!env.SPOTIFY_CLIENT_ID && !!env.SPOTIFY_CLIENT_SECRET;

const redirectUri = () => env.SPOTIFY_REDIRECT_URI ?? `${env.BETTER_AUTH_URL}/api/integrations/spotify/callback`;

const requireEnabled = () => {
  if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) {
    throw new HttpError(503, 'Spotify is not set up on this server.');
  }

  return { clientId: env.SPOTIFY_CLIENT_ID, clientSecret: env.SPOTIFY_CLIENT_SECRET };
};

/**
 * The `state` of the connect link: the user and an expiry, encrypted. The callback may arrive on another host than the
 * app (Spotify only allows `127.0.0.1` locally, the session cookie lives on `localhost`), so it can't rely on the
 * session; this tells it who connected, and can't be made for someone else's account.
 */
const createState = (userId: string) => encryptSecret(JSON.stringify({ userId, expiresAt: Date.now() + STATE_TTL_MS }));

export const readState = (state: string) => {
  try {
    const { userId, expiresAt } = JSON.parse(decryptSecret(state)) as { userId?: unknown; expiresAt?: unknown };

    if (typeof userId === 'string' && typeof expiresAt === 'number' && expiresAt > Date.now()) return userId;
  } catch {
    // Falls through: a broken or forged state.
  }

  throw new HttpError(400, 'This Spotify link has expired. Try connecting again.');
};

/** Spotify's sign-in page for this app, asking for the scopes above. */
export const spotifyAuthorizeUrl = (userId: string) => {
  const { clientId } = requireEnabled();
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: SCOPES.join(' '),
    state: createState(userId),
    show_dialog: 'true',
  });

  return `${ACCOUNTS}/authorize?${params}`;
};

type TokenResponse = { access_token: string; expires_in: number; refresh_token?: string };

const requestToken = async (body: Record<string, string>) => {
  const { clientId, clientSecret } = requireEnabled();
  const response = await fetch(`${ACCOUNTS}/api/token`, {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams(body),
  });

  if (response.status === 400 || response.status === 401) return null;
  if (!response.ok) throw new HttpError(502, `Spotify answered with status ${response.status}.`);

  return (await response.json()) as TokenResponse;
};

const accessTokenFields = (token: TokenResponse) => ({
  accessTokenEncrypted: encryptSecret(token.access_token),
  accessTokenExpiresAt: Date.now() + token.expires_in * 1000,
});

const getSpotifyRow = (userId: string) =>
  db.query.integrations.findFirst({
    where: and(eq(integrations.userId, userId), eq(integrations.provider, 'spotify')),
  });

/** The connected account, or undefined. */
export const getSpotifyIntegration = async (userId: string) => {
  const row = await getSpotifyRow(userId);

  return row ? { ...row, config: row.config as SpotifyConfig } : undefined;
};

/** Finishes the connect flow: swaps the code for tokens, looks up the account and stores it (encrypted). */
export const connectSpotify = async (userId: string, code: string) => {
  const token = await requestToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() });

  if (!token?.refresh_token) throw new HttpError(422, 'Spotify did not accept the sign-in. Try again.');

  const me = await fetch(`${API}/me`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Authorization: `Bearer ${token.access_token}` },
  });

  if (!me.ok) throw new HttpError(502, `Spotify answered with status ${me.status}.`);

  const profile = (await me.json()) as { id: string; display_name?: string | null; product?: string };
  const values = {
    config: {
      spotifyUserId: profile.id,
      displayName: profile.display_name || profile.id,
      product: profile.product ?? null,
      ...accessTokenFields(token),
    } satisfies SpotifyConfig,
    secretEncrypted: encryptSecret(token.refresh_token),
    secretHint: '',
  };

  await db
    .insert(integrations)
    .values({ userId, provider: 'spotify', ...values })
    .onConflictDoUpdate({ target: [integrations.userId, integrations.provider], set: values });
};

export const disconnectSpotify = (userId: string) =>
  db.delete(integrations).where(and(eq(integrations.userId, userId), eq(integrations.provider, 'spotify')));

/**
 * A valid access token for the user's Spotify: the cached one, or a fresh one from the refresh token (Spotify may hand
 * out a new refresh token too). A revoked connection is removed, so the dashboard asks to connect again.
 */
export const getSpotifyAccessToken = async (userId: string, { forceRefresh = false } = {}) => {
  const integration = await getSpotifyIntegration(userId);

  if (!integration) throw new HttpError(404, 'No Spotify account is connected.');

  const { config } = integration;

  if (
    !forceRefresh &&
    config.accessTokenEncrypted &&
    (config.accessTokenExpiresAt ?? 0) > Date.now() + EXPIRY_MARGIN_MS
  ) {
    return { accessToken: decryptSecret(config.accessTokenEncrypted), expiresAt: config.accessTokenExpiresAt ?? 0 };
  }

  const token = await requestToken({
    grant_type: 'refresh_token',
    refresh_token: decryptSecret(integration.secretEncrypted),
  });

  if (!token) {
    await disconnectSpotify(userId);
    throw new HttpError(409, 'The Spotify connection has expired. Connect Spotify again.');
  }

  const fields = accessTokenFields(token);

  await db
    .update(integrations)
    .set({
      config: { ...config, ...fields },
      ...(token.refresh_token ? { secretEncrypted: encryptSecret(token.refresh_token) } : {}),
    })
    .where(eq(integrations.id, integration.id));

  return { accessToken: token.access_token, expiresAt: fields.accessTokenExpiresAt };
};

/** Calls the Web API as the user; retries once with a fresh token when Spotify says the token is no good. */
const spotifyGet = async <T>(userId: string, path: string): Promise<T> => {
  const call = async (forceRefresh: boolean) => {
    const { accessToken } = await getSpotifyAccessToken(userId, { forceRefresh });

    return fetch(`${API}${path}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  };
  let response = await call(false);

  if (response.status === 401) response = await call(true);
  if (response.status === 404 || response.status === 400) throw new HttpError(404, 'Song not found on Spotify.');
  if (response.status === 429) throw new HttpError(429, 'Spotify is busy. Try again in a moment.');
  if (!response.ok) throw new HttpError(502, `Spotify answered with status ${response.status}.`);

  return (await response.json()) as T;
};

type ApiTrack = {
  id: string;
  name: string;
  duration_ms: number;
  artists?: { name: string }[];
  album?: { images?: { url: string; width?: number | null }[] };
};

const toTrack = (track: ApiTrack): SpotifyTrack => {
  const images = [...(track.album?.images ?? [])].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));

  return {
    id: track.id,
    title: track.name,
    artist: track.artists?.map(({ name }) => name).join(', ') || null,
    durationSeconds: Math.round(track.duration_ms / 1000),
    // The smallest cover that is still sharp at 2x in a 40px list.
    imageUrl: (images.find(({ width }) => (width ?? 0) >= 64) ?? images.at(-1))?.url ?? null,
  };
};

/** A track id from a share link (`open.spotify.com/.../track/<id>`) or URI (`spotify:track:<id>`), if it is one. */
export const parseSpotifyTrackId = (input: string) => {
  const text = input.trim();
  const fromUri = /^spotify:track:([0-9A-Za-z]{22})$/.exec(text);

  if (fromUri) return fromUri[1];

  try {
    const url = new URL(text);

    if (url.hostname !== 'open.spotify.com') return null;

    const match = /\/track\/([0-9A-Za-z]{22})(?:\/|$)/.exec(url.pathname);

    return match ? match[1] : null;
  } catch {
    return null;
  }
};

export const getSpotifyTrack = async (userId: string, trackId: string) => {
  if (!SPOTIFY_TRACK_ID.test(trackId)) throw new HttpError(404, 'Song not found on Spotify.');

  return toTrack(await spotifyGet<ApiTrack>(userId, `/tracks/${trackId}`));
};

/** Search results for the add-song dialog; a pasted track link finds just that track. */
export const searchSpotifyTracks = async (userId: string, search: string): Promise<SpotifyTrack[]> => {
  const trackId = parseSpotifyTrackId(search);

  if (trackId) return [await getSpotifyTrack(userId, trackId)];

  const params = new URLSearchParams({ q: search, type: 'track', limit: '10' });
  const result = await spotifyGet<{ tracks?: { items?: ApiTrack[] } }>(userId, `/search?${params}`);

  return (result.tracks?.items ?? []).map(toTrack);
};
