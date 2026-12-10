import { NextRequest } from 'next/server';

import { HttpError, handle } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { JELLYFIN_ITEM_ID, listJellyfinItems } from '@/lib/media/jellyfin';
import { jellyfinItemsSchema } from '@/types/editor';

/** Searches the signed-in user's Jellyfin for videos, or songs with `?kind=audio` (`?search=`), or looks up `?ids=a,b`. */
export const GET = handle(async (request: NextRequest) => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in first.');

  const search = request.nextUrl.searchParams.get('search')?.trim().slice(0, 100) || undefined;
  const ids = request.nextUrl.searchParams
    .get('ids')
    ?.split(',')
    .filter((id) => JELLYFIN_ITEM_ID.test(id))
    .slice(0, 30);
  const kind = request.nextUrl.searchParams.get('kind') === 'audio' ? 'audio' : 'video';

  return Response.json(
    jellyfinItemsSchema.parse({ items: await listJellyfinItems(session.user.id, { search, ids, kind }) }),
  );
});
