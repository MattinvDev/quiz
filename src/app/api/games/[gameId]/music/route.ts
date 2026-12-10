import { handle, uuidParam } from '@/lib/api/server';
import { requireGameOwner } from '@/lib/games/games';
import { getGameMusic } from '@/lib/music/game-music';

/** The songs this game plays per screen; owner only, like the big screen that plays them. */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/games/[gameId]/music'>) => {
  const game = await requireGameOwner(uuidParam((await ctx.params).gameId));

  return Response.json(await getGameMusic(game));
});
