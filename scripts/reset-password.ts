/**
 * Sets a new password for an existing account, for when someone is locked out and no reset email can be sent:
 *
 *   npm run auth:reset-password -- <email> [new-password]
 *
 * Without a password it makes a random one and prints it. It signs the account out everywhere. Runs against the
 * DATABASE_URL in .env.local, so the local database unless you point it elsewhere.
 */
import { randomBytes } from 'node:crypto';

import { loadEnvConfig } from '@next/env';
import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from '../src/db/schema';

loadEnvConfig(process.cwd());

const MIN_LENGTH = 10; // same as emailAndPassword.minPasswordLength in src/lib/auth/auth.ts

const main = async () => {
  const [email, given] = process.argv.slice(2);

  if (!email) {
    console.error('Usage: npm run auth:reset-password -- <email> [new-password]');
    process.exit(1);
  }

  if (given !== undefined && given.length < MIN_LENGTH) {
    console.error(`The password needs at least ${MIN_LENGTH} characters.`);
    process.exit(1);
  }

  const password = given ?? randomBytes(12).toString('base64url');
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(client, { schema, casing: 'snake_case' });

  try {
    const user = await db.query.user.findFirst({ where: eq(schema.user.email, email.toLowerCase()) });

    if (!user) throw new Error(`No account with the email ${email}.`);

    const updated = await db
      .update(schema.account)
      .set({ password: await hashPassword(password), updatedAt: new Date() })
      .where(and(eq(schema.account.userId, user.id), eq(schema.account.providerId, 'credential')))
      .returning({ id: schema.account.id });

    if (updated.length === 0) throw new Error(`${email} has no password sign-in to reset.`);

    await db.delete(schema.session).where(eq(schema.session.userId, user.id));
    console.log(`New password for ${email}: ${password}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
};

void main();
