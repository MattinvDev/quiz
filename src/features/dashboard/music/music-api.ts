import { upload } from '@vercel/blob/client';
import { z } from 'zod';

import { apiRequest } from '@/lib/api/client';
import {
  CreateSongPayload,
  MAX_SONG_BYTES,
  quizMusicSchema,
  MusicSlot,
  songLibrarySchema,
  songSchema,
  updateSongPayloadSchema,
} from '@/types/music';
import { okResponseSchema } from '@/types/quiz';

export const songsQueryKey = ['songs'] as const;

export const quizMusicQueryKey = (quizId: string) => ['quiz-music', quizId] as const;

export const getSongLibrary = () => apiRequest('/api/songs', songLibrarySchema);

export const createSong = (payload: CreateSongPayload) =>
  apiRequest('/api/songs', songSchema, { method: 'POST', body: payload });

export const updateSong = (songId: string, payload: z.input<typeof updateSongPayloadSchema>) =>
  apiRequest(`/api/songs/${songId}`, songSchema, { method: 'PATCH', body: payload });

export const deleteSong = (songId: string) =>
  apiRequest(`/api/songs/${songId}`, okResponseSchema, { method: 'DELETE' });

export const getQuizMusic = (quizId: string) => apiRequest(`/api/quizzes/${quizId}/music`, quizMusicSchema);

export const setQuizMusic = (quizId: string, slot: MusicSlot, songIds: string[]) =>
  apiRequest(`/api/quizzes/${quizId}/music`, quizMusicSchema, { method: 'PUT', body: { slot, songIds } });

/** "Artist - Title.mp3" becomes both fields; anything else only a title. */
export const songTextFromFileName = (fileName: string) => {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/_/g, ' ')
    .trim();
  const [artist, ...rest] = base.split(/\s+[-–]\s+/);

  return rest.length > 0
    ? { artist: artist.slice(0, 200), title: rest.join(' - ').slice(0, 200) }
    : { title: base.slice(0, 200) || fileName.slice(0, 200), artist: null };
};

/** Length of an audio file in whole seconds, read by the browser; `null` when it can't tell within a few seconds. */
const readDuration = (file: File) =>
  new Promise<number | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value: number | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 5000);

    audio.preload = 'metadata';
    audio.addEventListener(
      'loadedmetadata',
      () => done(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null),
      { once: true },
    );
    audio.addEventListener('error', () => done(null), { once: true });
    audio.src = url;
  });

export class SongFileError extends Error {
  constructor(readonly reason: 'type' | 'size' | 'full') {
    super(reason);
  }
}

/**
 * Uploads one audio file straight from the browser to the private Blob store (our upload route only hands out the
 * token), then adds it to the library.
 */
export const uploadSong = async (file: File, userId: string, onProgress: (percentage: number) => void) => {
  if (file.type && !file.type.startsWith('audio/')) throw new SongFileError('type');
  if (file.size > MAX_SONG_BYTES) throw new SongFileError('size');

  const durationSeconds = await readDuration(file);
  const safeName = file.name.replace(/[^\w.-]+/g, '-').slice(-120) || 'song';
  const blob = await upload(`songs/${userId}/${safeName}`, file, {
    access: 'private',
    handleUploadUrl: '/api/songs/upload',
    contentType: file.type || undefined,
    multipart: file.size > 8 * 1024 * 1024,
    onUploadProgress: ({ percentage }) => onProgress(percentage),
  });

  return createSong({
    ...songTextFromFileName(file.name),
    durationSeconds,
    source: { provider: 'upload', url: blob.url, pathname: blob.pathname },
  });
};
