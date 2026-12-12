import { HttpError, handle } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { disconnectSpotify, getSpotifyIntegration, spotifyEnabled } from '@/lib/media/spotify';
import { spotifyStatusSchema } from '@/types/integrations';

const requireUserId = async () => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in first.');

  return session.user.id;
};

/** Whether Spotify is set up on the server and connected to this account; never returns a token. */
export const GET = handle(async () => {
  const userId = await requireUserId();
  const integration = spotifyEnabled() ? await getSpotifyIntegration(userId) : undefined;

  return Response.json(
    spotifyStatusSchema.parse(
      integration
        ? {
            enabled: true,
            connected: true,
            displayName: integration.config.displayName,
            premium: integration.config.product === 'premium',
          }
        : { enabled: spotifyEnabled(), connected: false },
    ),
  );
});

export const DELETE = handle(async () => {
  await disconnectSpotify(await requireUserId());

  return Response.json({ enabled: spotifyEnabled(), connected: false });
});
