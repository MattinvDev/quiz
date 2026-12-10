import { index, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import { user } from './auth';

export const integrationProvider = pgEnum('integration_provider', ['jellyfin']);

export type JellyfinConfig = { serverUrl: string };

/**
 * A user's connection to an outside media server. `secretEncrypted` holds the API key, encrypted with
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
    config: jsonb().$type<JellyfinConfig>().notNull(),
    secretEncrypted: text().notNull(),
    /** Last 4 characters of the key, so the settings page can show which key is stored. */
    secretHint: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [unique().on(table.userId, table.provider), index().on(table.userId)],
);
