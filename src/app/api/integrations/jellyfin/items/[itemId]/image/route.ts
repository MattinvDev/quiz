import { HttpError, handle } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { JELLYFIN_ITEM_ID, jellyfinFetch, requireJellyfinCredentials } from '@/lib/media/jellyfin';

/** Poster of a Jellyfin item for the clip picker, fetched with the user's key (which stays on the server). */
export const GET = handle(
  async (_request: Request, ctx: RouteContext<'/api/integrations/jellyfin/items/[itemId]/image'>) => {
    const { itemId } = await ctx.params;

    if (!JELLYFIN_ITEM_ID.test(itemId)) throw new HttpError(404, 'Not found.');

    const session = await getSession();

    if (!session) throw new HttpError(401, 'Sign in first.');

    const { serverUrl, apiKey } = await requireJellyfinCredentials(session.user.id);
    let upstream: Response;

    try {
      upstream = await jellyfinFetch(serverUrl, apiKey, `/Items/${itemId}/Images/Primary?maxWidth=480`);
    } catch (error) {
      if (error instanceof HttpError) throw error;

      throw new HttpError(502, 'Could not reach the Jellyfin server.');
    }

    const contentType = upstream.headers.get('content-type') ?? '';

    if (!upstream.ok) throw new HttpError(upstream.status === 404 ? 404 : 502, `Jellyfin answered ${upstream.status}.`);
    if (!contentType.startsWith('image/')) throw new HttpError(502, 'Jellyfin sent an unexpected content type.');

    return new Response(upstream.body, {
      headers: { 'Content-Type': contentType, 'Cache-Control': 'private, max-age=86400' },
    });
  },
);
