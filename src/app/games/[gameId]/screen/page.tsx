import type { Metadata } from 'next';
import { headers } from 'next/headers';

import Server from '@/features/quiz/components/server/server';
import { requireOwnedGamePage } from '@/lib/games/page-access';

export const metadata: Metadata = { title: 'Quizzy Battles' };

/** The big screen (beamer/TV): questions, videos, rankings and the join QR code; only for the quiz owner. */
export default async function ScreenPage({ params }: PageProps<'/games/[gameId]/screen'>) {
  const { gameId } = await params;

  await requireOwnedGamePage(gameId, `/games/${gameId}/screen`);

  const requestHeaders = await headers();
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https');

  return <Server gameId={gameId} joinBaseUrl={`${protocol}://${host}`} />;
}
