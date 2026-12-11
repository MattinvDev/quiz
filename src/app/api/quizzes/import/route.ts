import { handle, readBody } from '@/lib/api/server';
import { importQuiz } from '@/lib/quizzes/quiz-file';
import { quizFileSchema } from '@/types/quiz-file';

/** Creates a new quiz from an exported file (the browser reads the file and sends its JSON). */
export const POST = handle(async (request: Request) =>
  Response.json(await importQuiz(await readBody(request, quizFileSchema)), { status: 201 }),
);
