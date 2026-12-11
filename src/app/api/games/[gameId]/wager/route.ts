import { handle, readBody, uuidParam } from '@/lib/api/server';
import { placeWager } from '@/lib/games/ending';
import { TEAM_TOKEN_HEADER } from '@/lib/games/tokens';
import { wagerPayloadSchema } from '@/types/plot-twists';

/** A team bets on the last question while betting is open; needs the team's token in `X-Quiz-Token`. */
export const POST = handle(async (request: Request, ctx: RouteContext<'/api/games/[gameId]/wager'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const { clientId, amount } = await readBody(request, wagerPayloadSchema);

  await placeWager(gameId, clientId, amount, request.headers.get(TEAM_TOKEN_HEADER));

  return Response.json({ ok: true });
});
