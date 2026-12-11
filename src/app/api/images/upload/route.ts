import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';

import { handle, HttpError } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { imageUploadPrefix, imageUploadsEnabled } from '@/lib/media/images';
import { MAX_IMAGE_BYTES } from '@/types/editor';

/**
 * Hands the browser a short-lived token to upload one question picture straight to the private Blob store. The path
 * must be in the user's own folder; saving the question checks it again.
 */
export const POST = handle(async (request: Request) => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in to upload pictures.');

  const userId = session.user.id;

  if (!imageUploadsEnabled()) throw new HttpError(503, 'Uploads are not set up on this server.');

  let body: HandleUploadBody;

  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    throw new HttpError(400, 'Request body must be JSON.');
  }

  if (body.type !== 'blob.generate-client-token') throw new HttpError(400, 'Unsupported upload event.');

  return Response.json(
    await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(imageUploadPrefix(userId)) || pathname.includes('..')) {
          throw new HttpError(403, 'Uploads go into your own folder.');
        }

        return {
          allowedContentTypes: ['image/webp', 'image/jpeg', 'image/png'],
          maximumSizeInBytes: MAX_IMAGE_BYTES,
          addRandomSuffix: true,
        };
      },
    }),
  );
});
