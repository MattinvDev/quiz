import { NextRequest } from 'next/server';

import { handle, uuidParam } from '@/lib/api/server';
import { getTeamChoices } from '@/lib/games/ending';
import { TEAM_TOKEN_HEADER } from '@/lib/games/tokens';

/** The team's own bet and vote (`?team=<id>`); needs the team's token in `X-Quiz-Token`. */
export const GET = handle(async (request: NextRequest, ctx: RouteContext<'/api/games/[gameId]/choices'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const teamId = uuidParam(request.nextUrl.searchParams.get('team') ?? '');

  return Response.json(await getTeamChoices(gameId, teamId, request.headers.get(TEAM_TOKEN_HEADER)));
});
