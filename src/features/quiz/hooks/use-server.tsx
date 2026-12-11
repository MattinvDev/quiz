import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getServerSession, updateServerSession } from '@/features/quiz/services/quiz-service';
import { ServerSession, UpdateSessionPayload } from '@/types/quiz';

const useQuizServerGetActiveSession = (serverSessionId?: string, enabled = true) => {
  return useQuery<ServerSession>({
    queryKey: ['activeServerSession', serverSessionId],
    queryFn: () => getServerSession(serverSessionId as string),
    enabled: !!serverSessionId,
    // Poll every 2 seconds for real-time updates when enabled
    refetchInterval: enabled ? 2000 : false,
    refetchIntervalInBackground: true,
  });
};

const useQuizServerUpdateSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSessionPayload) => updateServerSession(payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['activeServerSession'] });
      void queryClient.invalidateQueries({ queryKey: ['gameEnding'] });
    },
  });
};

export { useQuizServerGetActiveSession, useQuizServerUpdateSession };
