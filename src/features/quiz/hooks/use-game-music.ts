import { useQuery } from '@tanstack/react-query';

import { getGameMusic } from '@/features/quiz/services/quiz-service';

/**
 * Songs of the game for the big screen. The pick is fixed per game on the server, so refetching (to pick up songs the
 * owner changed in the dashboard) never switches a song that is playing.
 */
export const useGameMusic = (gameId: string) =>
  useQuery({ queryKey: ['gameMusic', gameId], queryFn: () => getGameMusic(gameId), staleTime: 30_000 });
