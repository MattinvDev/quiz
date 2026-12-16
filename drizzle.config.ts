import { loadEnvConfig } from '@next/env';
import { defineConfig } from 'drizzle-kit';

// Same .env files as `next dev` (.env.local); never .env.production.local, so a stray production file can't be picked up.
loadEnvConfig(process.cwd(), true);

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  casing: 'snake_case',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
});
