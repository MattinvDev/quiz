/**
 * Applies the migrations in `drizzle/` and prints the result or the real error. `drizzle-kit migrate` can stop
 * without a word against Neon; this uses drizzle's own `migrate()` instead. Use it for production:
 *
 *   DATABASE_URL='<Neon unpooled URL>' npm run db:migrate:verbose
 *
 * Without DATABASE_URL set it uses the one in .env.local (the local database).
 */
import { loadEnvConfig } from '@next/env';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

// Development mode: reads .env.local and never .env.production.local, so a stray production file can't be picked up.
loadEnvConfig(process.cwd(), true);

const main = async () => {
  const url = process.env.DATABASE_URL;

  if (!url) throw new Error('DATABASE_URL is not set.');

  // Only the host, so the password never ends up in a terminal or log.
  console.log(`Migrating ${new URL(url).host} ...`);

  const client = postgres(url, { max: 1, onnotice: () => undefined });

  try {
    await migrate(drizzle(client), { migrationsFolder: './drizzle' });

    const applied = await client<{ count: string }[]>`select count(*) from drizzle.__drizzle_migrations`;

    console.log(`Done: ${applied[0].count} migrations applied in total.`);
  } finally {
    await client.end();
  }
};

main().catch((error: unknown) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
