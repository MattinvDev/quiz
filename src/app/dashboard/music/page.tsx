import type { Metadata } from 'next';

import MusicLibrary from '@/features/dashboard/music/music-library';
import { requirePageUser } from '@/lib/auth/require-user';

export const metadata: Metadata = { title: 'Music | Quiz' };

export default async function MusicPage() {
  const user = await requirePageUser('/dashboard/music');

  return <MusicLibrary userId={user.id} />;
}
