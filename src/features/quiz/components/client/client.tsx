import ScreenProvider from '@/features/quiz/components/client/components/screen-provider/screen-provider';
import QuizClientContextProvider from '@/features/quiz/components/client/context/quiz-client-context-provider';

export type QuizClientProps = {
  params: Promise<{ client: string }>;
};

const Client = async ({ params }: QuizClientProps) => {
  const { client } = await params;

  return (
    <QuizClientContextProvider clientId={client}>
      <ScreenProvider />
    </QuizClientContextProvider>
  );
};

export default Client;
