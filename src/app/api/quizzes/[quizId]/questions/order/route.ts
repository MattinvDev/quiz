import { handle, readBody, uuidParam } from '@/lib/api/server';
import { reorderQuestions } from '@/lib/quizzes/quizzes';
import { reorderPayloadSchema } from '@/types/editor';

/** Sets the order of the quiz's questions. */
export const PUT = handle(async (request: Request, ctx: RouteContext<'/api/quizzes/[quizId]/questions/order'>) => {
  const { questionIds } = await readBody(request, reorderPayloadSchema);

  await reorderQuestions(uuidParam((await ctx.params).quizId), questionIds);

  return Response.json({ ok: true });
});
