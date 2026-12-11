import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getEnding, getTeamChoices, postSabotageVote, postWager } from '@/features/quiz/services/quiz-service';

/**
 * The plot twists and the scores after them, polled while the ending (or betting) is on screen. `poll: false` fetches
 * once, for a game that has ended.
 */
const useEnding = (gameId: string | undefined, enabled: boolean, poll = true) =>
  useQuery({
    queryKey: ['gameEnding', gameId],
    queryFn: () => getEnding(gameId as string),
    enabled: enabled && !!gameId,
    refetchInterval: enabled && poll ? 2000 : false,
    refetchIntervalInBackground: true,
  });

/** The team's own bet and vote, so a reloaded phone shows them again. */
const useTeamChoices = (gameId: string | undefined, clientId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ['teamChoices', gameId, clientId],
    queryFn: () => getTeamChoices({ gameId: gameId as string, clientId: clientId as string }),
    enabled: enabled && !!gameId && !!clientId,
  });

const usePlaceWager = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postWager,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teamChoices'] }),
  });
};

const useSabotageVote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postSabotageVote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teamChoices'] }),
  });
};

export { useEnding, usePlaceWager, useSabotageVote, useTeamChoices };
