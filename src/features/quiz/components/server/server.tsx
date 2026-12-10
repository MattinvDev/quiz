import React from 'react';

import ScreenProvider from '@/features/quiz/components/server/components/screen-provider/screen-provider';
import QuizServerContextProvider from '@/features/quiz/components/server/context/quiz-server-context-provider';

type ServerProps = {
  gameId: string;
  joinBaseUrl: string;
};

const Server = ({ gameId, joinBaseUrl }: ServerProps) => {
  return (
    <QuizServerContextProvider gameId={gameId} joinBaseUrl={joinBaseUrl}>
      <ScreenProvider />
    </QuizServerContextProvider>
  );
};

export default Server;
