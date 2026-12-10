import React from 'react';

import ScreenProvider from '@/features/quiz/components/host/components/screen-provider/screen-provider';
import QuizHostContextProvider from '@/features/quiz/components/host/context/quiz-host-context-provider';

type HostProps = {
  gameId: string;
};

const Host = ({ gameId }: HostProps) => {
  return (
    <QuizHostContextProvider gameId={gameId}>
      <ScreenProvider />
    </QuizHostContextProvider>
  );
};

export default Host;
