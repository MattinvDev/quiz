import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';

import { db } from '@/db';
import { questions } from '@/db/schema';
import { HttpError, handle, uuidParam } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { JELLYFIN_ITEM_ID, jellyfinFetch, requireJellyfinCredentials } from '@/lib/media/jellyfin';

/**
 * Streams a Jellyfin clip of a question to the big screen without exposing the API key. The player loads
 * `.../main.m3u8`; segment paths in the playlist are relative, so they come back through this route too. Only the
 * quiz owner (the big screen is owner-only) may stream, with the key stored on their account.
 *
 * `path` is `main.m3u8`, a segment path from that playlist, or `thumbnail` for the item's primary image.
 */
const SEGMENT = /^[\w.-]+$/;
const KEY_PARAMS = new Set(['api_key', 'apikey']);
const ALLOWED_TYPES = /^(application\/(vnd\.apple\.mpegurl|x-mpegurl)|audio\/mpegurl|video\/|audio\/|image\/)/i;

/** Drops any API key Jellyfin wrote into playlist URIs, so it never reaches the browser. */
const stripKeys = (uri: string) => {
  const [path, query] = uri.split('?');

  if (!query) return uri;

  const params = new URLSearchParams(query);

  for (const name of [...params.keys()]) if (KEY_PARAMS.has(name.toLowerCase())) params.delete(name);

  const rest = params.toString();

  return rest ? `${path}?${rest}` : path;
};

const rewritePlaylist = (playlist: string, itemBase: string) =>
  playlist
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();

      if (!trimmed) return line;

      if (trimmed.startsWith('#'))
        return line.replace(/URI="([^"]+)"/g, (_, uri: string) => `URI="${rewriteUri(uri, itemBase)}"`);

      return rewriteUri(trimmed, itemBase);
    })
    .join('\n');

/**
 * Jellyfin appends its segment parameters with `&` to whatever query the playlist request had. We send the key in a
 * header, so there is none and it writes `0.ts&runtimeTicks=0`; the first `&` has to become the `?`.
 */
const fixQueryStart = (uri: string) => (!uri.includes('?') && uri.includes('&') ? uri.replace('&', '?') : uri);

/** Absolute URIs into this item's folder become relative again (so they resolve to this route). */
const rewriteUri = (uri: string, itemBase: string) =>
  stripKeys(fixQueryStart(uri.startsWith(itemBase) ? uri.slice(itemBase.length) : uri));

export const GET = handle(
  async (request: NextRequest, ctx: RouteContext<'/api/media/jellyfin/[questionId]/[clip]/[...path]'>) => {
    const { questionId: rawQuestionId, clip, path } = await ctx.params;
    const questionId = uuidParam(rawQuestionId);

    if (
      (clip !== 'start' && clip !== 'end') ||
      path.length === 0 ||
      path.some((part) => !SEGMENT.test(part) || part === '..')
    ) {
      throw new HttpError(404, 'Not found.');
    }

    const session = await getSession();

    if (!session) throw new HttpError(401, 'Sign in to play this clip.');

    const question = await db.query.questions.findFirst({ where: eq(questions.id, questionId), with: { quiz: true } });

    if (!question || question.quiz.ownerId !== session.user.id) throw new HttpError(404, 'Not found.');

    const source = question.media?.[clip];

    if (source?.provider !== 'jellyfin' || !JELLYFIN_ITEM_ID.test(source.itemId))
      throw new HttpError(404, 'Not found.');

    const { serverUrl, apiKey } = await requireJellyfinCredentials(session.user.id);
    const query = new URLSearchParams(request.nextUrl.searchParams);

    for (const name of [...query.keys()]) if (KEY_PARAMS.has(name.toLowerCase())) query.delete(name);

    const isThumbnail = path.length === 1 && path[0] === 'thumbnail';
    const upstreamPath = isThumbnail
      ? `/Items/${source.itemId}/Images/Primary?maxWidth=1280`
      : `/Videos/${source.itemId}/${path.join('/')}${query.size > 0 ? `?${query}` : ''}`;
    let upstream: Response;

    try {
      upstream = await jellyfinFetch(serverUrl, apiKey, upstreamPath, {
        headers: request.headers.get('range') ? { Range: request.headers.get('range') as string } : {},
      });
    } catch (error) {
      if (error instanceof HttpError) throw error;

      throw new HttpError(502, 'Could not reach the Jellyfin server.');
    }

    const contentType = upstream.headers.get('content-type') ?? '';

    if (!upstream.ok) throw new HttpError(upstream.status === 404 ? 404 : 502, `Jellyfin answered ${upstream.status}.`);
    if (!ALLOWED_TYPES.test(contentType)) throw new HttpError(502, 'Jellyfin sent an unexpected content type.');

    if (/mpegurl/i.test(contentType) || path[path.length - 1].endsWith('.m3u8')) {
      const itemBase = `${serverUrl}/Videos/${source.itemId}/`;

      return new Response(rewritePlaylist(await upstream.text(), itemBase), {
        headers: {
          'Content-Type': contentType || 'application/vnd.apple.mpegurl',
          'Cache-Control': 'private, no-store',
        },
      });
    }

    const headers = new Headers({ 'Content-Type': contentType, 'Cache-Control': 'private, max-age=3600' });

    for (const name of ['content-length', 'content-range', 'accept-ranges']) {
      const value = upstream.headers.get(name);

      if (value) headers.set(name, value);
    }

    return new Response(upstream.body, { status: upstream.status, headers });
  },
);
