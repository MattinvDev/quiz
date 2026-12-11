import type { Metadata } from 'next';

import ScreenProvider from '@/features/quiz/components/client/components/screen-provider/screen-provider';
import QuizClientContextProvider from '@/features/quiz/components/client/context/quiz-client-context-provider';

export const metadata: Metadata = { title: 'Quizzy Battles' };

/** A player's phone: follows the game and answers questions for this team. */
export default async function PlayPage({ params }: PageProps<'/play/[teamId]'>) {
  const { teamId } = await params;

  return (
    <QuizClientContextProvider clientId={teamId}>
      <ScreenProvider />
    </QuizClientContextProvider>
  );
}
