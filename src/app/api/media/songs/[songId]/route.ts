import { get } from '@vercel/blob';
import { NextRequest } from 'next/server';

import { HttpError, handle, uuidParam } from '@/lib/api/server';
import { JELLYFIN_ITEM_ID, jellyfinFetch, requireJellyfinCredentials } from '@/lib/media/jellyfin';
import { requireSongOwner, requireUserId, uploadsEnabled } from '@/lib/music/songs';

const AUDIO_TYPES = /^(audio|video)\//i;
const PASS_HEADERS = ['content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified'];

/** Copies the headers a media element needs for seeking; `Range` requests answer 206. */
const mediaResponse = (
  body: ReadableStream<Uint8Array> | null,
  upstream: Pick<Headers, 'get'>,
  contentType: string,
) => {
  const headers = new Headers({ 'Content-Type': contentType, 'Cache-Control': 'private, max-age=3600' });

  for (const name of PASS_HEADERS) {
    const value = upstream.get(name);

    if (value) headers.set(name, value);
  }

  return new Response(body, { status: upstream.get('content-range') ? 206 : 200, headers });
};

/**
 * Streams a song of the signed-in user: a private Blob upload, or a Jellyfin audio item with the stored key added
 * here (never sent to the browser). Songs from a link play directly, so they are only redirected. Owner only: the
 * library preview and the big screen are both owner-only pages.
 */
export const GET = handle(async (request: NextRequest, ctx: RouteContext<'/api/media/songs/[songId]'>) => {
  const songId = uuidParam((await ctx.params).songId);
  const userId = await requireUserId();
  const song = await requireSongOwner(songId, userId);
  const range = request.headers.get('range');
  const { source } = song;

  if (source.provider === 'url') return Response.redirect(source.url, 307);

  if (source.provider === 'upload') {
    if (!uploadsEnabled()) throw new HttpError(503, 'Uploads are not set up on this server.');

    const blob = await get(source.url, { access: 'private', headers: range ? { Range: range } : undefined });

    if (!blob || blob.statusCode !== 200) throw new HttpError(404, 'The uploaded file was not found.');

    return mediaResponse(blob.stream, blob.headers, blob.blob.contentType);
  }

  // Spotify plays in Spotify's own player on the big screen; there is no file to stream.
  if (source.provider === 'spotify') throw new HttpError(404, 'Spotify songs play through Spotify.');

  if (!JELLYFIN_ITEM_ID.test(source.itemId)) throw new HttpError(404, 'Not found.');

  const { serverUrl, apiKey } = await requireJellyfinCredentials(userId);
  let upstream: Response;

  try {
    // `static=true` sends the original file, so the browser can seek (to the song's start) with Range requests.
    upstream = await jellyfinFetch(serverUrl, apiKey, `/Audio/${source.itemId}/stream?static=true`, {
      headers: range ? { Range: range } : {},
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;

    throw new HttpError(502, 'Could not reach the Jellyfin server.');
  }

  const contentType = upstream.headers.get('content-type') ?? '';

  if (!upstream.ok) throw new HttpError(upstream.status === 404 ? 404 : 502, `Jellyfin answered ${upstream.status}.`);
  if (!AUDIO_TYPES.test(contentType)) throw new HttpError(502, 'Jellyfin sent an unexpected content type.');

  return mediaResponse(upstream.body, upstream.headers, contentType);
});
