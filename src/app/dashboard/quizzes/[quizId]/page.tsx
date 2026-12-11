import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';

import QuizEditor from '@/features/dashboard/editor/quiz-editor';
import { HttpError } from '@/lib/api/server';
import { requirePageUser } from '@/lib/auth/require-user';
import { listGames } from '@/lib/quizzes/dashboard-data';
import { getEditorQuiz } from '@/lib/quizzes/quizzes';

export const metadata: Metadata = { title: 'Edit quiz | Quizzy Battles' };

const loadEditor = async (quizId: string, userId: string) => {
  try {
    return await Promise.all([getEditorQuiz(quizId), listGames(userId)]);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound();

    throw error;
  }
};

export default async function Page({ params }: PageProps<'/dashboard/quizzes/[quizId]'>) {
  const { quizId } = await params;
  const user = await requirePageUser(`/dashboard/quizzes/${quizId}`);

  if (!z.uuid().safeParse(quizId).success) notFound();

  const [quiz, games] = await loadEditor(quizId, user.id);

  return <QuizEditor initialQuiz={quiz} games={games.filter((game) => game.quizId === quizId)} />;
}
