import { and, eq, ne } from 'drizzle-orm';
import type { Metadata } from 'next';

import { db } from '@/db';
import { games } from '@/db/schema';
import JoinForm from '@/features/join/join-form';

export const metadata: Metadata = { title: 'Join | Quizzy Battles' };

export default async function JoinPage({ params }: PageProps<'/join/[code]'>) {
  const joinCode = decodeURIComponent((await params).code)
    .trim()
    .toUpperCase();
  const game = await db.query.games.findFirst({
    where: and(eq(games.joinCode, joinCode), ne(games.status, 'finished')),
    with: { quiz: { columns: { title: true, languages: true } } },
  });

  return (
    <JoinForm joinCode={joinCode} game={game ? { quizTitle: game.quiz.title, languages: game.quiz.languages } : null} />
  );
}
