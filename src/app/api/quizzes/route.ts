import { handle, readBody } from '@/lib/api/server';
import { createQuiz } from '@/lib/quizzes/quizzes';
import { createQuizPayloadSchema } from '@/types/editor';

/** Creates an empty quiz for the signed-in user. */
export const POST = handle(async (request: Request) =>
  Response.json(await createQuiz(await readBody(request, createQuizPayloadSchema)), { status: 201 }),
);
