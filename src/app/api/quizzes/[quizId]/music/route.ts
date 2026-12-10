import { handle, readBody, uuidParam } from '@/lib/api/server';
import { getQuizMusic, setQuizMusic } from '@/lib/music/songs';
import { updateQuizMusicPayloadSchema } from '@/types/music';

type Context = RouteContext<'/api/quizzes/[quizId]/music'>;

const quizId = async (ctx: Context) => uuidParam((await ctx.params).quizId);

/** Song ids per screen of the quiz. */
export const GET = handle(async (_request: Request, ctx: Context) =>
  Response.json(await getQuizMusic(await quizId(ctx))),
);

/** Replaces the songs of one screen. Allowed while a game runs: it picks up the change on its next fetch. */
export const PUT = handle(async (request: Request, ctx: Context) => {
  const { slot, songIds } = await readBody(request, updateQuizMusicPayloadSchema);

  return Response.json(await setQuizMusic(await quizId(ctx), slot, songIds));
});
