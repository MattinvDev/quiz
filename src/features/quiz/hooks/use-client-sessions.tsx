import { useQuery } from '@tanstack/react-query';

import { getClientSessions } from '@/features/quiz/services/quiz-service';
import { ClientSession } from '@/types/quiz';

const useClientSessions = (
  serverSessionId?: string,
  enabled: boolean = true,
  refetchInterval: number | false = 2000,
) => {
  const isEnabled = enabled && !!serverSessionId;

  return useQuery<ClientSession[]>({
    queryKey: ['quizClientSessions', serverSessionId],
    queryFn: () => getClientSessions(serverSessionId as string),
    enabled: isEnabled,
    refetchInterval: isEnabled ? refetchInterval : false,
    refetchIntervalInBackground: true,
  });
};

export { useClientSessions };
