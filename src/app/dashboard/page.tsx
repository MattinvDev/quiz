import type { Metadata } from 'next';

import Overview from '@/features/dashboard/overview/overview';
import { requirePageUser } from '@/lib/auth/require-user';
import { getTeamTotal, listGames, listQuizSummaries } from '@/lib/quizzes/dashboard-data';

export const metadata: Metadata = { title: 'Overview | Quizzy Battles' };

const RECENT_GAMES = 5;

export default async function DashboardPage() {
  const user = await requirePageUser('/dashboard');
  const [quizzes, games, teams] = await Promise.all([
    listQuizSummaries(user.id),
    listGames(user.id),
    getTeamTotal(user.id),
  ]);

  return (
    <Overview
      userName={user.name}
      quizzes={quizzes}
      recentGames={games.slice(0, RECENT_GAMES)}
      stats={{
        quizzes: quizzes.length,
        questions: quizzes.reduce((total, quiz) => total + quiz.questionCount, 0),
        gamesPlayed: games.filter(({ status }) => status === 'finished').length,
        teams,
      }}
    />
  );
}
