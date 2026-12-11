import 'server-only';
import { del } from '@vercel/blob';
import { sql } from 'drizzle-orm';

import { db } from '@/db';
import { type QuestionImage, questions } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import { env } from '@/lib/env';

export const imageUploadsEnabled = () => !!env.BLOB_READ_WRITE_TOKEN;

/** Blob pathnames of a user's pictures all start with this, so an upload can't be claimed by another account. */
export const imageUploadPrefix = (userId: string) => `images/${userId}/`;

/** Our route for a question's picture: uploads are private, so the big screen can't load them from the Blob store. */
export const questionImagePath = (questionId: string) => `/api/media/questions/${questionId}/image`;

/**
 * The URL a browser loads a question's picture from. Uploads carry their file name, so a replaced picture gets a new
 * URL and never comes from the cache.
 */
export const questionImageUrl = (questionId: string, image: QuestionImage | null) =>
  !image
    ? null
    : image.provider === 'url'
      ? image.url
      : `${questionImagePath(questionId)}?v=${encodeURIComponent(image.pathname.split('/').pop() ?? '')}`;

/** An uploaded picture must be in the user's own folder of our Blob store. */
export const assertOwnImageUpload = (userId: string, image: QuestionImage) => {
  if (image.provider !== 'upload') return;

  const url = new URL(image.url);

  if (
    !image.pathname.startsWith(imageUploadPrefix(userId)) ||
    image.pathname.includes('..') ||
    !url.hostname.endsWith('.blob.vercel-storage.com') ||
    decodeURIComponent(url.pathname) !== `/${image.pathname}`
  ) {
    throw new HttpError(422, 'That picture is not one of your uploads.');
  }
};

/**
 * Deletes uploaded pictures no question uses any more. A duplicated question shares its picture with the original, so
 * a file only goes once the last question that shows it lets go.
 */
export const releaseImages = async (images: (QuestionImage | null | undefined)[]) => {
  if (!imageUploadsEnabled()) return;

  for (const url of new Set(images.flatMap((image) => (image?.provider === 'upload' ? [image.url] : [])))) {
    const inUse = await db
      .select({ id: questions.id })
      .from(questions)
      .where(sql`${questions.image}->>'url' = ${url}`)
      .limit(1);

    if (inUse.length > 0) continue;

    // The question is saved either way; a file that fails to delete only costs storage, so log it instead of failing.
    await del(url).catch((error: unknown) => console.error('Could not delete picture upload', error));
  }
};
