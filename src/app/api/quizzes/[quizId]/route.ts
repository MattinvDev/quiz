import { handle, readBody, uuidParam } from '@/lib/api/server';
import { deleteQuiz, getEditorQuiz, updateQuiz } from '@/lib/quizzes/quizzes';
import { updateQuizPayloadSchema } from '@/types/editor';

type Context = RouteContext<'/api/quizzes/[quizId]'>;

const quizId = async (ctx: Context) => uuidParam((await ctx.params).quizId);

/** The quiz with all questions, for its owner's editor. */
export const GET = handle(async (_request: Request, ctx: Context) =>
  Response.json(await getEditorQuiz(await quizId(ctx))),
);

/** Renames the quiz or changes its languages (texts of a removed language are deleted). */
export const PATCH = handle(async (request: Request, ctx: Context) => {
  const id = await quizId(ctx);

  await updateQuiz(id, await readBody(request, updateQuizPayloadSchema));

  return Response.json(await getEditorQuiz(id));
});

/** Deletes the quiz with its questions and games. */
export const DELETE = handle(async (_request: Request, ctx: Context) => {
  await deleteQuiz(await quizId(ctx));

  return Response.json({ ok: true });
});
