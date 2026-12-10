import { handle, uuidParam } from '@/lib/api/server';
import { getQuestions, isGameOwner } from '@/lib/games/games';

/** Questions of the game; correct answers only for the quiz owner (players get them through the game state). */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/games/[gameId]/questions'>) => {
  const gameId = uuidParam((await ctx.params).gameId);

  return Response.json(await getQuestions(gameId, await isGameOwner(gameId)));
});
