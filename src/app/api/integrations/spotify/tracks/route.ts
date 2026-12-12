import { NextRequest } from 'next/server';
import { z } from 'zod';

import { HttpError, handle } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { searchSpotifyTracks } from '@/lib/media/spotify';

/** Searches Spotify tracks for the add-song dialog (`?search=`); a pasted track link returns that track. */
export const GET = handle(async (request: NextRequest) => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in first.');

  const search = z.string().trim().min(1).max(200).safeParse(request.nextUrl.searchParams.get('search'));

  if (!search.success) return Response.json({ tracks: [] });

  return Response.json({ tracks: await searchSpotifyTracks(session.user.id, search.data) });
});
