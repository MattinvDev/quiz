import type { Metadata } from 'next';

import type { SpotifyOutcome } from '@/features/dashboard/settings/spotify-connection';
import VideoSources from '@/features/dashboard/settings/video-sources';
import { requirePageUser } from '@/lib/auth/require-user';

export const metadata: Metadata = { title: 'Video and music sources | Quizzy Battles' };

const SPOTIFY_OUTCOMES: SpotifyOutcome[] = ['connected', 'denied', 'expired', 'error', 'unavailable'];

export default async function SettingsPage({ searchParams }: PageProps<'/dashboard/settings'>) {
  await requirePageUser('/dashboard/settings');

  // Set by the Spotify connect flow on its way back (see `/api/integrations/spotify/callback`).
  const { spotify } = await searchParams;
  const spotifyOutcome = SPOTIFY_OUTCOMES.find((outcome) => outcome === spotify);

  return <VideoSources spotifyOutcome={spotifyOutcome} />;
}
