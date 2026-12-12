import { z } from 'zod';

/**
 * Contract of the music library (`/api/songs`), a quiz's song choices (`/api/quizzes/<id>/music`) and the songs a game
 * plays (`/api/games/<id>/music`). All three are owner-only.
 */

/** Screens that play music, in the order the dashboard lists them. */
export const MUSIC_SLOTS = [
  'questions',
  'teamOverview',
  'podium',
  'speedPodium',
  'corrections',
  'ultimateWinner',
] as const;

export const musicSlotSchema = z.enum(MUSIC_SLOTS);

export type MusicSlot = z.infer<typeof musicSlotSchema>;

/** Uploads: per file and per account. Keep in step with what the Blob store's plan allows. */
export const MAX_SONG_BYTES = 20 * 1024 * 1024;
export const MAX_LIBRARY_BYTES = 250 * 1024 * 1024;
export const MAX_SONGS = 300;

const SPOTIFY_ID = /^[0-9A-Za-z]{22}$/;

const JELLYFIN_ID = /^[0-9a-f]{32}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const songTextSchema = {
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().max(200).nullable().optional(),
  startSeconds: z.number().int().min(0).max(3600).optional(),
  durationSeconds: z.number().int().min(0).max(86_400).nullable().optional(),
};

/** A new song: a file the browser just uploaded to Blob, a link, a Jellyfin audio item or a Spotify track. */
export const createSongPayloadSchema = z.object({
  ...songTextSchema,
  source: z.discriminatedUnion('provider', [
    z.object({
      provider: z.literal('upload'),
      url: z.url({ protocol: /^https$/ }).max(2000),
      pathname: z.string().max(500),
    }),
    z.object({ provider: z.literal('url'), url: z.url({ protocol: /^https?$/ }).max(2000) }),
    z.object({ provider: z.literal('jellyfin'), itemId: z.string().regex(JELLYFIN_ID, 'Not a Jellyfin item id.') }),
    z.object({ provider: z.literal('spotify'), trackId: z.string().regex(SPOTIFY_ID, 'Not a Spotify track id.') }),
  ]),
});

export type CreateSongPayload = z.infer<typeof createSongPayloadSchema>;

export const updateSongPayloadSchema = z.object(songTextSchema).partial();

export const songProviderSchema = z.enum(['upload', 'url', 'jellyfin', 'spotify']);

export const songSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  artist: z.string().nullable(),
  provider: songProviderSchema,
  /**
   * Where the dashboard can preview it: our media route for uploads and Jellyfin, the link itself for links. Spotify
   * songs can't play outside Spotify's player: this is the track's page on open.spotify.com.
   */
  playUrl: z.string(),
  /** Jellyfin item, for its album art. */
  jellyfinItemId: z.string().nullable(),
  /** Spotify track, and its album art. */
  spotifyTrackId: z.string().nullable(),
  coverUrl: z.string().nullable(),
  sizeBytes: z.number().nullable(),
  startSeconds: z.number().int(),
  durationSeconds: z.number().int().nullable(),
  /** Quizzes that play this song somewhere. */
  quizCount: z.number().int(),
  createdAt: z.string(),
});

export type Song = z.infer<typeof songSchema>;

export const songLibrarySchema = z.object({
  songs: z.array(songSchema),
  usedBytes: z.number(),
  maxBytes: z.number(),
  maxSongs: z.number(),
  /** False when no Blob store is configured; the library then only takes links and Jellyfin songs. */
  uploadsEnabled: z.boolean(),
});

export type SongLibrary = z.infer<typeof songLibrarySchema>;

/** Song ids per screen of one quiz. */
export const quizMusicSchema = z.object({ slots: z.record(musicSlotSchema, z.array(z.uuid())) });

export type QuizMusic = z.infer<typeof quizMusicSchema>;

export const updateQuizMusicPayloadSchema = z.object({
  slot: musicSlotSchema,
  songIds: z.array(z.uuid()).max(MAX_SONGS),
});

/**
 * One song as the big screen plays it: an audio file (`url`) for the browser's own audio, or a Spotify track for the
 * Spotify player that the big screen opens with the owner's account.
 */
export const screenSongSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('audio'), url: z.string(), startSeconds: z.number().int() }),
  z.object({ provider: z.literal('spotify'), trackId: z.string(), startSeconds: z.number().int() }),
]);

export type ScreenSong = z.infer<typeof screenSongSchema>;

/**
 * What a game plays: a song per question (by question number - 1) and one per other screen; `null` means silence.
 * The pick is fixed per game, so reloading the big screen keeps the same song.
 */
export const gameMusicSchema = z.object({
  questions: z.array(screenSongSchema.nullable()),
  teamOverview: screenSongSchema.nullable(),
  podium: screenSongSchema.nullable(),
  speedPodium: screenSongSchema.nullable(),
  corrections: screenSongSchema.nullable(),
  ultimateWinner: screenSongSchema.nullable(),
});

export type GameMusic = z.infer<typeof gameMusicSchema>;
