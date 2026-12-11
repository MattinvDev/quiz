import { handle, uuidParam } from '@/lib/api/server';
import { exportQuiz } from '@/lib/quizzes/quiz-file';

/** Downloads the quiz as a JSON file. `X-Left-Out-Pictures` counts uploaded pictures that stayed behind. */
export const GET = handle(async (_request: Request, ctx: RouteContext<'/api/quizzes/[quizId]/export'>) => {
  const { file, leftOutPictures } = await exportQuiz(uuidParam((await ctx.params).quizId));
  const name =
    file.title
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase()
      .slice(0, 80) || 'quiz';

  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}.quiz.json"`,
      'X-Left-Out-Pictures': String(leftOutPictures),
      'Cache-Control': 'no-store',
    },
  });
});
