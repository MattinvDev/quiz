import { NextRequest } from 'next/server';
import { z } from 'zod';

import { HttpError, handle, readBody, uuidParam } from '@/lib/api/server';
import { listAnswers, submitAnswer } from '@/lib/games/games';
import { TEAM_TOKEN_HEADER } from '@/lib/games/tokens';
import { answerPostSchema } from '@/types/quiz';

/** All answers to one question (`?question=<number>`); `[]` while nobody answered. */
export const GET = handle(async (request: NextRequest, ctx: RouteContext<'/api/games/[gameId]/answers'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const question = z.coerce.number().int().positive().safeParse(request.nextUrl.searchParams.get('question'));

  if (!question.success) throw new HttpError(400, 'Query parameter `question` must be a question number.');

  return Response.json(await listAnswers(gameId, question.data));
});

/** A team answers the current question; needs the team's token in the `X-Quiz-Token` header. */
export const POST = handle(async (request: NextRequest, ctx: RouteContext<'/api/games/[gameId]/answers'>) => {
  const gameId = uuidParam((await ctx.params).gameId);
  const body = await readBody(request, answerPostSchema);

  return Response.json(await submitAnswer(gameId, body, request.headers.get(TEAM_TOKEN_HEADER)), { status: 201 });
});
