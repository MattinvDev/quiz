import { handle, uuidParam } from '@/lib/api/server';
import { duplicateQuestion } from '@/lib/quizzes/quizzes';

/** Copies a question right after itself. */
export const POST = handle(async (_request: Request, ctx: RouteContext<'/api/questions/[questionId]/duplicate'>) =>
  Response.json(await duplicateQuestion(uuidParam((await ctx.params).questionId)), { status: 201 }),
);
