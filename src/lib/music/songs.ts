import 'server-only';
import { BlobNotFoundError, del, head } from '@vercel/blob';
import { and, countDistinct, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/db';
import { quizSongs, songs, SongSource } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { getSpotifyTrack } from '@/lib/media/spotify';
import { requireQuizOwner } from '@/lib/quizzes/quizzes';
import {
  CreateSongPayload,
  MAX_LIBRARY_BYTES,
  MAX_SONG_BYTES,
  MAX_SONGS,
  MUSIC_SLOTS,
  MusicSlot,
  QuizMusic,
  Song,
  SongLibrary,
  updateSongPayloadSchema,
} from '@/types/music';

type SongRow = typeof songs.$inferSelect;

export const uploadsEnabled = () => !!env.BLOB_READ_WRITE_TOKEN;

/** Blob pathnames of a user's uploads all start with this, so an upload can't be claimed by another account. */
export const uploadPrefix = (userId: string) => `songs/${userId}/`;

export const requireUserId = async () => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in to manage your music.');

  return session.user.id;
};

/** The song, after checking that the signed-in user owns it. Someone else's song is a 404, so ids don't leak. */
export const requireSongOwner = async (songId: string, userId?: string) => {
  const ownerId = userId ?? (await requireUserId());
  const song = await db.query.songs.findFirst({ where: eq(songs.id, songId) });

  if (!song || song.ownerId !== ownerId) throw new HttpError(404, 'Song not found.');

  return song;
};

/** Our streaming route for songs a browser can't load directly (private uploads, Jellyfin). */
export const songMediaPath = (songId: string) => `/api/media/songs/${songId}`;

export const songPlayUrl = (song: Pick<SongRow, 'id' | 'source'>) => {
  if (song.source.provider === 'url') return song.source.url;
  if (song.source.provider === 'spotify') return `https://open.spotify.com/track/${song.source.trackId}`;

  return songMediaPath(song.id);
};

const toSong = (row: SongRow, quizCount: number): Song => ({
  id: row.id,
  title: row.title,
  artist: row.artist,
  provider: row.source.provider,
  playUrl: songPlayUrl(row),
  jellyfinItemId: row.source.provider === 'jellyfin' ? row.source.itemId : null,
  spotifyTrackId: row.source.provider === 'spotify' ? row.source.trackId : null,
  coverUrl: row.source.provider === 'spotify' ? row.source.imageUrl : null,
  sizeBytes: row.source.provider === 'upload' ? row.source.sizeBytes : null,
  startSeconds: row.startSeconds,
  durationSeconds: row.durationSeconds,
  quizCount,
  createdAt: row.createdAt.toISOString(),
});

const usage = (rows: SongRow[]) => ({
  count: rows.length,
  bytes: rows.reduce((total, row) => total + (row.source.provider === 'upload' ? row.source.sizeBytes : 0), 0),
});

const loadSongs = (ownerId: string) =>
  db.query.songs.findMany({ where: eq(songs.ownerId, ownerId), orderBy: [desc(songs.createdAt)] });

export const getSongLibrary = async (): Promise<SongLibrary> => {
  const ownerId = await requireUserId();
  const rows = await loadSongs(ownerId);
  const counts =
    rows.length === 0
      ? []
      : await db
          .select({ songId: quizSongs.songId, quizCount: countDistinct(quizSongs.quizId) })
          .from(quizSongs)
          .where(
            inArray(
              quizSongs.songId,
              rows.map(({ id }) => id),
            ),
          )
          .groupBy(quizSongs.songId);
  const countBySong = new Map(counts.map(({ songId, quizCount }) => [songId, quizCount]));

  return {
    songs: rows.map((row) => toSong(row, countBySong.get(row.id) ?? 0)),
    usedBytes: usage(rows).bytes,
    maxBytes: MAX_LIBRARY_BYTES,
    maxSongs: MAX_SONGS,
    uploadsEnabled: uploadsEnabled(),
  };
};

/**
 * Checked before the browser gets an upload token: the path must be inside the user's folder and the library must
 * have room. Returns the largest file size still allowed.
 */
export const assertCanUpload = async (userId: string, pathname: string) => {
  if (!uploadsEnabled()) throw new HttpError(503, 'Uploads are not set up on this server.');
  if (!pathname.startsWith(uploadPrefix(userId)) || pathname.includes('..')) {
    throw new HttpError(403, 'Uploads go into your own music folder.');
  }

  const { count, bytes } = usage(await loadSongs(userId));

  if (count >= MAX_SONGS) throw new HttpError(422, `Your library is full (${MAX_SONGS} songs).`);
  if (bytes >= MAX_LIBRARY_BYTES) throw new HttpError(422, 'Your library has no storage left. Delete uploads first.');

  return Math.min(MAX_SONG_BYTES, MAX_LIBRARY_BYTES - bytes);
};

/**
 * Turns the payload into what is stored: an upload is looked up in Blob, so its size can't be faked; a Spotify track is
 * looked up on Spotify (with the user's connected account), so it exists and gets its album art.
 */
const resolveSource = async (userId: string, source: CreateSongPayload['source']): Promise<SongSource> => {
  if (source.provider === 'spotify') {
    const track = await getSpotifyTrack(userId, source.trackId);

    return { provider: 'spotify', trackId: track.id, imageUrl: track.imageUrl };
  }

  if (source.provider !== 'upload') return source;

  await assertCanUpload(userId, source.pathname);

  let blob: Awaited<ReturnType<typeof head>>;

  try {
    blob = await head(source.url);
  } catch (error) {
    if (error instanceof BlobNotFoundError) throw new HttpError(422, 'The uploaded file was not found.');

    throw error;
  }

  if (blob.pathname !== source.pathname) throw new HttpError(422, 'The upload does not match its path.');
  if (!blob.contentType.startsWith('audio/')) throw new HttpError(422, 'Only audio files can be uploaded.');

  return { provider: 'upload', url: blob.url, pathname: blob.pathname, sizeBytes: blob.size };
};

export const createSong = async (input: CreateSongPayload) => {
  const ownerId = await requireUserId();

  if (input.source.provider !== 'upload' && usage(await loadSongs(ownerId)).count >= MAX_SONGS) {
    throw new HttpError(422, `Your library is full (${MAX_SONGS} songs).`);
  }

  const source = await resolveSource(ownerId, input.source);
  const [song] = await db
    .insert(songs)
    .values({
      ownerId,
      title: input.title,
      artist: input.artist || null,
      source,
      startSeconds: input.startSeconds ?? 0,
      durationSeconds: input.durationSeconds ?? null,
    })
    .returning();

  return toSong(song, 0);
};

export const updateSong = async (songId: string, input: z.infer<typeof updateSongPayloadSchema>) => {
  await requireSongOwner(songId);

  const [song] = await db
    .update(songs)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.artist !== undefined ? { artist: input.artist || null } : {}),
      ...(input.startSeconds !== undefined ? { startSeconds: input.startSeconds } : {}),
      ...(input.durationSeconds !== undefined ? { durationSeconds: input.durationSeconds } : {}),
    })
    .where(eq(songs.id, songId))
    .returning();
  const [{ quizCount }] = await db
    .select({ quizCount: countDistinct(quizSongs.quizId) })
    .from(quizSongs)
    .where(eq(quizSongs.songId, songId));

  return toSong(song, quizCount);
};

/** Deletes the song (quizzes stop playing it) and its uploaded file. */
export const deleteSong = async (songId: string) => {
  const song = await requireSongOwner(songId);

  await db.delete(songs).where(eq(songs.id, songId));

  if (song.source.provider === 'upload' && uploadsEnabled()) {
    // The row is gone either way; a file that fails to delete only costs storage, so log it instead of failing.
    await del(song.source.url).catch((error: unknown) => console.error('Could not delete song upload', error));
  }
};

const emptySlots = () => Object.fromEntries(MUSIC_SLOTS.map((slot) => [slot, [] as string[]])) as QuizMusic['slots'];

export const getQuizMusic = async (quizId: string): Promise<QuizMusic> => {
  await requireQuizOwner(quizId);

  const rows = await db.select().from(quizSongs).where(eq(quizSongs.quizId, quizId));
  const slots = emptySlots();

  for (const row of rows) slots[row.slot].push(row.songId);

  return { slots };
};

/** Replaces the songs of one screen; every song must be in the quiz owner's library. */
export const setQuizMusic = async (quizId: string, slot: MusicSlot, songIds: string[]) => {
  const quiz = await requireQuizOwner(quizId);
  const unique = [...new Set(songIds)];

  if (unique.length > 0) {
    const owned = await db
      .select({ id: songs.id })
      .from(songs)
      .where(and(eq(songs.ownerId, quiz.ownerId), inArray(songs.id, unique)));

    if (owned.length !== unique.length) throw new HttpError(422, 'Some songs are not in your library.');
  }

  await db.transaction(async (tx) => {
    await tx.delete(quizSongs).where(and(eq(quizSongs.quizId, quizId), eq(quizSongs.slot, slot)));

    if (unique.length > 0) await tx.insert(quizSongs).values(unique.map((songId) => ({ quizId, slot, songId })));
  });

  return getQuizMusic(quizId);
};
