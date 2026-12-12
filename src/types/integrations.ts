import { z } from 'zod';

export const jellyfinStatusSchema = z.discriminatedUnion('connected', [
  z.object({ connected: z.literal(false) }),
  z.object({
    connected: z.literal(true),
    serverUrl: z.string(),
    /** Last 4 characters of the stored key. */
    keyHint: z.string(),
    serverName: z.string().optional(),
    version: z.string().nullable().optional(),
  }),
]);

export type JellyfinStatus = z.infer<typeof jellyfinStatusSchema>;

/** The Spotify connection; `enabled` is false when the server has no Spotify app set up. */
export const spotifyStatusSchema = z.discriminatedUnion('connected', [
  z.object({ enabled: z.boolean(), connected: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    connected: z.literal(true),
    displayName: z.string(),
    /** Playing on the big screen needs Spotify Premium. */
    premium: z.boolean(),
  }),
]);

export type SpotifyStatus = z.infer<typeof spotifyStatusSchema>;

export const spotifyTrackSchema = z.object({
  id: z.string(),
  title: z.string(),
  artist: z.string().nullable(),
  durationSeconds: z.number().int(),
  imageUrl: z.string().nullable(),
});

export type SpotifyTrack = z.infer<typeof spotifyTrackSchema>;

export const spotifyTracksSchema = z.object({ tracks: z.array(spotifyTrackSchema) });

/** A short-lived token for the big screen's Spotify player (only for the signed-in owner's own account). */
export const spotifyTokenSchema = z.object({ accessToken: z.string(), expiresAt: z.number() });
