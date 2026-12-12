import { redirect } from 'next/navigation';

import { getSession } from '@/lib/auth/session';
import { spotifyAuthorizeUrl, spotifyEnabled } from '@/lib/media/spotify';

/** Sends the signed-in user to Spotify to allow this app; Spotify returns them to `../callback`. */
export const GET = async () => {
  const session = await getSession();

  if (!session) redirect('/sign-in?next=/dashboard/settings');
  if (!spotifyEnabled()) redirect('/dashboard/settings?spotify=unavailable');

  redirect(spotifyAuthorizeUrl(session.user.id));
};
