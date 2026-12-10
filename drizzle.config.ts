import { loadEnvConfig } from '@next/env';
import { defineConfig } from 'drizzle-kit';

// Same .env files as Next.js (.env.local in development).
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  casing: 'snake_case',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
});
