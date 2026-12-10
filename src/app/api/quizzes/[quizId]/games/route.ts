import { HttpError, handle, uuidParam } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { createGame } from '@/lib/games/games';

/** Starts a new game of a quiz the signed-in user owns. */
export const POST = handle(async (_request: Request, ctx: RouteContext<'/api/quizzes/[quizId]/games'>) => {
  const quizId = uuidParam((await ctx.params).quizId);
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in to start a game.');

  return Response.json(await createGame(quizId, session.user.id), { status: 201 });
});
