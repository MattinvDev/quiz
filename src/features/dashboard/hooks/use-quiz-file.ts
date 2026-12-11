'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ApiError, ApiErrorBody, codeForStatus } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/client';
import { importResultSchema, quizFileSchema } from '@/types/quiz-file';

/** A file that isn't a quiz export: not JSON at all, or JSON that doesn't match (`path` names the first problem). */
export class QuizFileError extends Error {
  constructor(
    readonly reason: 'json' | 'format',
    readonly path = '',
  ) {
    super(reason);
  }
}

/** Downloads a quiz as a `.quiz.json` file; resolves with how many uploaded pictures stayed behind. */
export const useExportQuiz = () =>
  useMutation({
    mutationFn: async (quizId: string) => {
      const response = await fetch(`/api/quizzes/${quizId}/export`, { cache: 'no-store' });

      if (!response.ok) {
        const body = (await response.json().catch(() => undefined)) as Partial<ApiErrorBody> | undefined;

        throw new ApiError(
          response.status,
          body?.error?.code ?? codeForStatus(response.status),
          body?.error?.message ?? response.statusText,
        );
      }

      const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'quiz.json';
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');

      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);

      return Number(response.headers.get('x-left-out-pictures') ?? 0);
    },
  });

/** Reads a quiz file, checks it here first (so problems name the field), creates the quiz and opens it. */
export const useImportQuiz = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: async (file: File) => {
      let data: unknown;

      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new QuizFileError('json');
      }

      const parsed = quizFileSchema.safeParse(data);

      if (!parsed.success) throw new QuizFileError('format', parsed.error.issues[0]?.path.join('.') ?? '');

      return apiRequest('/api/quizzes/import', importResultSchema, { method: 'POST', body: parsed.data });
    },
    onSuccess: ({ id }) => {
      router.push(`/dashboard/quizzes/${id}`);
      router.refresh();
    },
  });
};
