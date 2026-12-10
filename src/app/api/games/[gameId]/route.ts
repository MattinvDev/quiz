import { handle, readBody, uuidParam } from '@/lib/api/server';
import { getServerSession, requireGameOwner, updateGame } from '@/lib/games/games';
import { updateSessionPayloadSchema } from '@/types/quiz';

/** Live state of a game; public, the screens poll it. */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/games/[gameId]'>) => {
  const gameId = uuidParam((await ctx.params).gameId);

  return Response.json(await getServerSession(gameId));
});

/** Host action; only the quiz owner. */
export const PATCH = handle(async (request: Request, ctx: RouteContext<'/api/games/[gameId]'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const game = await requireGameOwner(gameId);
  const { id: _id, ...payload } = await readBody(request, updateSessionPayloadSchema);

  await updateGame(game, payload);

  return Response.json({ ok: true });
});
