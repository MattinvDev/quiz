'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { apiRequest } from '@/lib/api/client';
import { createdSchema } from '@/types/editor';
import { okResponseSchema } from '@/types/quiz';

/** Starts a new game of a quiz and opens its host controls. */
export const useStartGame = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (quizId: string) => apiRequest(`/api/quizzes/${quizId}/games`, createdSchema, { method: 'POST' }),
    onSuccess: ({ id }) => router.push(`/games/${id}/host`),
  });
};

/** Ends a lobby or running game, so its quiz can be reordered again and the join code stops working. */
export const useEndGame = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (gameId: string) =>
      apiRequest(`/api/games/${gameId}`, okResponseSchema, { method: 'PATCH', body: { id: gameId, active: false } }),
    onSuccess: () => router.refresh(),
  });
};
