import { z } from 'zod';

import { handle, readBody, uuidParam } from '@/lib/api/server';
import { createQuestion } from '@/lib/quizzes/quizzes';

/** Adds an empty question at the end of the quiz. */
export const POST = handle(async (request: Request, ctx: RouteContext<'/api/quizzes/[quizId]/questions'>) => {
  const { type } = await readBody(request, z.object({ type: z.enum(['abcd', 'video']).default('abcd') }));

  return Response.json(await createQuestion(uuidParam((await ctx.params).quizId), type), { status: 201 });
});
