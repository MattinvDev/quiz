import type { Metadata } from 'next';

import QuizzesPage from '@/features/dashboard/quizzes/quizzes-page';
import { requirePageUser } from '@/lib/auth/require-user';
import { listQuizSummaries } from '@/lib/quizzes/dashboard-data';

export const metadata: Metadata = { title: 'Quizzes | Quizzy Battles' };

export default async function Page() {
  const user = await requirePageUser('/dashboard/quizzes');

  return <QuizzesPage quizzes={await listQuizSummaries(user.id)} />;
}
