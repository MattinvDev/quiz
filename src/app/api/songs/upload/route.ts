import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';

import { handle, HttpError } from '@/lib/api/server';
import { assertCanUpload, requireUserId, uploadsEnabled } from '@/lib/music/songs';

/**
 * Hands the browser a short-lived token to upload one song straight to Vercel Blob (files never pass through our
 * functions, which cap request bodies at 4.5 MB). The path must be in the user's own folder and the library must have
 * room; the browser then registers the file with `POST /api/songs`, which checks it again.
 */
export const POST = handle(async (request: Request) => {
  const userId = await requireUserId();

  if (!uploadsEnabled()) throw new HttpError(503, 'Uploads are not set up on this server.');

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
      onBeforeGenerateToken: async (pathname) => ({
        allowedContentTypes: ['audio/*'],
        maximumSizeInBytes: await assertCanUpload(userId, pathname),
        addRandomSuffix: true,
      }),
    }),
  );
});
