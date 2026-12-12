import 'server-only';
import { createHash } from 'node:crypto';

import { count, eq } from 'drizzle-orm';

import { db } from '@/db';
import { games, questions, quizSongs, songs } from '@/db/schema';
import { GameMusic, MusicSlot, ScreenSong } from '@/types/music';

import { songPlayUrl } from './songs';

type SongRow = typeof songs.$inferSelect;

/** A random generator (mulberry32) that always gives the same numbers for the same seed. */
const seededRandom = (seed: string) => {
  let state = createHash('sha256').update(seed).digest().readUInt32LE(0);

  return () => {
    state = (state + 0x6d2b79f5) | 0;

    let t = Math.imul(state ^ (state >>> 15), 1 | state);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Shuffles the songs the same way every time for the same seed (Fisher-Yates on a stable starting order). */
const seededShuffle = (items: SongRow[], seed: string) => {
  const random = seededRandom(seed);
  const shuffled = [...items].sort((a, b) => a.id.localeCompare(b.id));

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};

const toScreenSong = (song: SongRow | undefined): ScreenSong | null => {
  if (!song) return null;
  if (song.source.provider === 'spotify') {
    return { provider: 'spotify', trackId: song.source.trackId, startSeconds: song.startSeconds };
  }

  return { provider: 'audio', url: songPlayUrl(song), startSeconds: song.startSeconds };
};

/**
 * The songs a game plays. Each screen's songs are shuffled with the game id as seed: question N gets song N of that
 * order (so no song repeats until all have played), every other screen gets the first. The same game always gets the
 * same songs, so a reload of the big screen doesn't switch songs midway. The caller has checked ownership.
 */
export const getGameMusic = async (game: Pick<typeof games.$inferSelect, 'id' | 'quizId'>): Promise<GameMusic> => {
  const rows = await db
    .select({ slot: quizSongs.slot, song: songs })
    .from(quizSongs)
    .innerJoin(songs, eq(songs.id, quizSongs.songId))
    .where(eq(quizSongs.quizId, game.quizId));
  const [{ total }] = await db.select({ total: count() }).from(questions).where(eq(questions.quizId, game.quizId));
  const order = (slot: MusicSlot) =>
    seededShuffle(
      rows.filter((row) => row.slot === slot).map((row) => row.song),
      `${game.id}:${slot}`,
    );
  const questionSongs = order('questions');

  return {
    questions: Array.from({ length: total }, (_, index) =>
      toScreenSong(questionSongs.length > 0 ? questionSongs[index % questionSongs.length] : undefined),
    ),
    teamOverview: toScreenSong(order('teamOverview')[0]),
    podium: toScreenSong(order('podium')[0]),
    speedPodium: toScreenSong(order('speedPodium')[0]),
    corrections: toScreenSong(order('corrections')[0]),
    ultimateWinner: toScreenSong(order('ultimateWinner')[0]),
  };
};
