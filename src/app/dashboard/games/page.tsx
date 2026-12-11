import type { Metadata } from 'next';

import GamesPage from '@/features/dashboard/games/games-page';
import { requirePageUser } from '@/lib/auth/require-user';
import { listGames } from '@/lib/quizzes/dashboard-data';

export const metadata: Metadata = { title: 'Games | Quizzy Battles' };

export default async function Page() {
  const user = await requirePageUser('/dashboard/games');

  return <GamesPage games={await listGames(user.id)} />;
}
