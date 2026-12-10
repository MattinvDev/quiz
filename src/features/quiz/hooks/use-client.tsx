import { useMutation, useQuery } from '@tanstack/react-query';

import { getClientSession, joinGame } from '@/features/quiz/services/quiz-service';
import { ClientSession, JoinGamePayload } from '@/types/quiz';

const useQuizJoinGame = () => {
  return useMutation({
    mutationFn: (payload: JoinGamePayload) => joinGame(payload),
  });
};

const useClient = (id: string) => {
  // null when the team does not exist (anymore)
  return useQuery<ClientSession | null>({
    queryKey: ['activeClientSession', id],
    queryFn: () => getClientSession(id),
  });
};

export { useQuizJoinGame, useClient };
