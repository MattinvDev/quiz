import { index, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth';

export const integrationProvider = pgEnum('integration_provider', ['jellyfin', 'spotify']);

export type JellyfinConfig = { serverUrl: string };

/**
 * The connected Spotify account. The refresh token is `secretEncrypted`; the short-lived access token is cached here,
 * encrypted too, with the time it runs out.
 */
export type SpotifyConfig = {
  spotifyUserId: string;
  displayName: string;
  /** Spotify's plan: playing in the browser needs `premium`. */
  product: string | null;
  accessTokenEncrypted?: string;
  /** Epoch milliseconds. */
  accessTokenExpiresAt?: number;
};

/**
 * A user's connection to an outside media service (Jellyfin, Spotify). `secretEncrypted` holds the API key or refresh
 * token, encrypted with
 * `SECRETS_ENCRYPTION_KEY` (see `src/lib/crypto/secrets.ts`); it is only decrypted server-side and never returned.
 */
export const integrations = pgTable(
  'integrations',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    provider: integrationProvider().notNull(),
    config: jsonb().$type<JellyfinConfig | SpotifyConfig>().notNull(),
    secretEncrypted: text().notNull(),
    /** Last 4 characters of the key, so the settings page can show which key is stored (Spotify: empty). */
    secretHint: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [unique().on(table.userId, table.provider), index().on(table.userId)],
);
