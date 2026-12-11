import type { Metadata } from 'next';

import VideoSources from '@/features/dashboard/settings/video-sources';
import { requirePageUser } from '@/lib/auth/require-user';

export const metadata: Metadata = { title: 'Video sources | Quizzy Battles' };

export default async function SettingsPage() {
  await requirePageUser('/dashboard/settings');

  return <VideoSources />;
}
