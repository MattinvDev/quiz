import { handle, uuidParam } from '@/lib/api/server';
import { listTeams } from '@/lib/games/games';

/** Teams of a game with their scores; `[]` while nobody joined yet. */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/games/[gameId]/teams'>) => {
  const gameId = uuidParam((await ctx.params).gameId);

  return Response.json(await listTeams(gameId));
});
