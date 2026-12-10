/**
 * Imports a quiz from a JSON file for an existing user:
 *
 *   npm run import:quiz -- <file.json> <owner-email>
 *
 * The file looks like `{ title, languages: ['en', ...], questions: [{ type, durationSeconds, correctAnswerIndex,
 * translations: { en: { text, answers: [...] } }, media? }] }`. `media` (video questions) is `{ start, end }`, each one of
 * `{ provider: 'jellyfin', itemId }`, `{ provider: 'youtube', videoId, startSeconds?, endSeconds? }` or
 * `{ provider: 'url', url }`.
 */
import { readFileSync } from 'node:fs';

import { loadEnvConfig } from '@next/env';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { z } from 'zod';

import * as schema from '../src/db/schema';

loadEnvConfig(process.cwd());

const mediaSourceSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('url'), url: z.url() }),
  z.object({
    provider: z.literal('youtube'),
    videoId: z.string().regex(/^[\w-]{11}$/),
    startSeconds: z.number().int().min(0).optional(),
    endSeconds: z.number().int().positive().optional(),
  }),
  z.object({ provider: z.literal('jellyfin'), itemId: z.string().regex(/^[0-9a-f]{32}$/i) }),
]);
const translationSchema = z.object({ text: z.string().min(1), answers: z.array(z.string().min(1)).min(2) });
const quizFileSchema = z.object({
  title: z.string().min(1).max(200),
  languages: z.array(z.string().min(2)).min(1),
  questions: z
    .array(
      z.object({
        type: z.enum(['abcd', 'video']).default('abcd'),
        durationSeconds: z.number().int().positive().default(20),
        correctAnswerIndex: z.number().int().min(0),
        translations: z.record(z.string(), translationSchema),
        media: z
          .object({
            start: mediaSourceSchema,
            end: mediaSourceSchema,
            startThumbnailUrl: z.url().optional(),
            endThumbnailUrl: z.url().optional(),
          })
          .nullish(),
      }),
    )
    .min(1),
});

const [file, ownerEmail] = process.argv.slice(2);

if (!file || !ownerEmail) {
  console.error('Usage: npm run import:quiz -- <file.json> <owner-email>');
  process.exit(1);
}

const main = async () => {
  const quiz = quizFileSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  const client = postgres(process.env.DATABASE_URL ?? '', { prepare: false, max: 1 });
  const db = drizzle(client, { schema, casing: 'snake_case' });

  try {
    const owner = await db.query.user.findFirst({ where: eq(schema.user.email, ownerEmail) });

    if (!owner) throw new Error(`No user with email ${ownerEmail}; sign up first.`);

    const quizId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(schema.quizzes)
        .values({ ownerId: owner.id, title: quiz.title, languages: quiz.languages })
        .returning({ id: schema.quizzes.id });

      for (const [position, question] of quiz.questions.entries()) {
        const [{ id: questionId }] = await tx
          .insert(schema.questions)
          .values({
            quizId: created.id,
            position,
            type: question.type,
            durationSeconds: question.durationSeconds,
            correctAnswerIndex: question.correctAnswerIndex,
            media: question.media ?? null,
          })
          .returning({ id: schema.questions.id });

        await tx.insert(schema.questionTranslations).values(
          Object.entries(question.translations).map(([language, { text, answers }]) => ({
            questionId,
            language,
            text,
            answers,
          })),
        );
      }

      return created.id;
    });

    console.log(`Imported "${quiz.title}" (${quiz.questions.length} questions) as quiz ${quizId} for ${ownerEmail}.`);
  } finally {
    await client.end();
  }
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
