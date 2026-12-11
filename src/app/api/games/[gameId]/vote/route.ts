import { handle, readBody, uuidParam } from '@/lib/api/server';
import { castSabotageVote } from '@/lib/games/ending';
import { TEAM_TOKEN_HEADER } from '@/lib/games/tokens';
import { votePayloadSchema } from '@/types/plot-twists';

/** A team votes in the sabotage twist while it is open; needs the team's token in `X-Quiz-Token`. */
export const POST = handle(async (request: Request, ctx: RouteContext<'/api/games/[gameId]/vote'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const { clientId, targetId } = await readBody(request, votePayloadSchema);

  await castSabotageVote(gameId, clientId, targetId, request.headers.get(TEAM_TOKEN_HEADER));

  return Response.json({ ok: true });
});
