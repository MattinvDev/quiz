import { get } from '@vercel/blob';
import { NextRequest } from 'next/server';

import { HttpError, handle, uuidParam } from '@/lib/api/server';
import { imageUploadsEnabled } from '@/lib/media/images';
import { requireQuestionOwner } from '@/lib/quizzes/quizzes';

/**
 * Serves a question's picture. Owner only, like the songs: the editor and the big screen are both owner-only pages.
 * A picture from a link is only redirected.
 */
export const GET = handle(
  async (_request: NextRequest, ctx: RouteContext<'/api/media/questions/[questionId]/image'>) => {
    const question = await requireQuestionOwner(uuidParam((await ctx.params).questionId));
    const { image } = question;

    if (!image) throw new HttpError(404, 'This question has no picture.');
    if (image.provider === 'url') return Response.redirect(image.url, 307);
    if (!imageUploadsEnabled()) throw new HttpError(503, 'Uploads are not set up on this server.');

    const blob = await get(image.url, { access: 'private' });

    if (!blob || blob.statusCode !== 200) throw new HttpError(404, 'The uploaded picture was not found.');

    return new Response(blob.stream, {
      headers: {
        'Content-Type': blob.blob.contentType,
        // Replacing a picture changes the stored URL, and the editor adds it to the link, so caching is safe.
        'Cache-Control': 'private, max-age=86400',
      },
    });
  },
);
