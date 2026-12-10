import { handle, readBody } from '@/lib/api/server';
import { joinGame } from '@/lib/games/games';
import { joinGamePayloadSchema } from '@/types/quiz';

/** A team joins with the game's code; the response holds the team's secret token, only this once. */
export const POST = handle(async (request: Request) => {
  const payload = await readBody(request, joinGamePayloadSchema);

  return Response.json(await joinGame(payload), { status: 201 });
});
