import { HttpError, handle } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { getSpotifyAccessToken } from '@/lib/media/spotify';
import { spotifyTokenSchema } from '@/types/integrations';

/**
 * A short-lived access token for the signed-in user's own Spotify, for the big screen's player (the Web Playback SDK
 * needs one in the browser). Never cached by the browser.
 */
export const GET = handle(async () => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in first.');

  return Response.json(spotifyTokenSchema.parse(await getSpotifyAccessToken(session.user.id)), {
    headers: { 'Cache-Control': 'no-store' },
  });
});
