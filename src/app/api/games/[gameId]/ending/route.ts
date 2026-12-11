import { handle, uuidParam } from '@/lib/api/server';
import { getEnding } from '@/lib/games/ending';
import { isGameOwner } from '@/lib/games/games';

/** The plot twists and the scores after them; public, but only the owner sees results before they are revealed. */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/games/[gameId]/ending'>) => {
  const gameId = uuidParam((await ctx.params).gameId);

  return Response.json(await getEnding(gameId, await isGameOwner(gameId)));
});
