import { handle, uuidParam } from '@/lib/api/server';
import { getTeam } from '@/lib/games/games';

export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/teams/[teamId]'>) => {
  const teamId = uuidParam((await ctx.params).teamId);

  return Response.json(await getTeam(teamId));
});
