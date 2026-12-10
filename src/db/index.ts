import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { env } from '@/lib/env';

import * as schema from './schema';

// One client per server instance; `prepare: false` keeps it compatible with Neon's pooled (PgBouncer) connection.
const client = postgres(env.DATABASE_URL, { prepare: false });

export const db = drizzle(client, { schema, casing: 'snake_case' });
