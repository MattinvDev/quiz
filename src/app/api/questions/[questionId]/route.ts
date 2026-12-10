import { handle, readBody, uuidParam } from '@/lib/api/server';
import { deleteQuestion, updateQuestion } from '@/lib/quizzes/quizzes';
import { updateQuestionPayloadSchema } from '@/types/editor';

type Context = RouteContext<'/api/questions/[questionId]'>;

/** Saves a whole question (the editor autosaves). */
export const PUT = handle(async (request: Request, ctx: Context) => {
  await updateQuestion(uuidParam((await ctx.params).questionId), await readBody(request, updateQuestionPayloadSchema));

  return Response.json({ ok: true });
});

export const DELETE = handle(async (_request: Request, ctx: Context) => {
  await deleteQuestion(uuidParam((await ctx.params).questionId));

  return Response.json({ ok: true });
});
