import { relations, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { user } from './auth';
import { quizzes } from './quiz';

/**
 * Where a song comes from. `upload` is a private Vercel Blob (streamed through `/api/media/songs/<id>`, so only the
 * owner can play it), `jellyfin` an audio item on the owner's server (same route, key added server-side), `url` any
 * public MP3/OGG/M4A link that the big screen loads directly, `spotify` a track the big screen plays through the
 * Spotify player with the owner's (Premium) account.
 */
export type SongSource =
  | { provider: 'upload'; url: string; pathname: string; sizeBytes: number }
  | { provider: 'url'; url: string }
  | { provider: 'jellyfin'; itemId: string }
  | { provider: 'spotify'; trackId: string; imageUrl: string | null };

/** A song in a user's music library. Quizzes pick songs from it per screen (`quiz_songs`). */
export const songs = pgTable(
  'songs',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: varchar({ length: 200 }).notNull(),
    artist: varchar({ length: 200 }),
    source: jsonb().$type<SongSource>().notNull(),
    /** Playback starts here, to skip a slow intro. */
    startSeconds: integer().notNull().default(0),
    /** Length of the whole song when known; only shown in the library. */
    durationSeconds: integer(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index().on(table.ownerId), check('songs_start_non_negative', sql`${table.startSeconds} >= 0`)],
);

/** The screens of a game that play music; see `MUSIC_SLOTS` in `types/music.ts`. */
export const musicSlot = pgEnum('music_slot', [
  'questions',
  'teamOverview',
  'podium',
  'speedPodium',
  'corrections',
  'ultimateWinner',
]);

/** Songs a quiz may play on one screen; the game picks among them (see `lib/music/game-music.ts`). */
export const quizSongs = pgTable(
  'quiz_songs',
  {
    quizId: uuid()
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    slot: musicSlot().notNull(),
    songId: uuid()
      .notNull()
      .references(() => songs.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.quizId, table.slot, table.songId] }), index().on(table.songId)],
);

export const songsRelations = relations(songs, ({ one, many }) => ({
  owner: one(user, { fields: [songs.ownerId], references: [user.id] }),
  quizSongs: many(quizSongs),
}));

export const quizSongsRelations = relations(quizSongs, ({ one }) => ({
  quiz: one(quizzes, { fields: [quizSongs.quizId], references: [quizzes.id] }),
  song: one(songs, { fields: [quizSongs.songId], references: [songs.id] }),
}));
