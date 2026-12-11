import type { Metadata } from 'next';

import Host from '@/features/quiz/components/host/host';
import { requireOwnedGamePage } from '@/lib/games/page-access';

export const metadata: Metadata = { title: 'Host | Quizzy Battles' };

/** The host's controls (usually on a phone); only for the quiz owner. */
export default async function HostPage({ params }: PageProps<'/games/[gameId]/host'>) {
  const { gameId } = await params;

  await requireOwnedGamePage(gameId, `/games/${gameId}/host`);

  return <Host gameId={gameId} />;
}
