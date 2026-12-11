'use client';

import { FileUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { QuizFileError, useImportQuiz } from '../hooks/use-quiz-file';
import AdminButton from '../ui/admin-button';
import { ErrorNotice, Notice } from '../ui/notice';

type ImportQuiz = ReturnType<typeof useImportQuiz>;

/** "Import" button: picks a `.quiz.json` file and creates a new quiz from it. */
export const ImportQuizButton = ({ importQuiz }: { importQuiz: ImportQuiz }) => {
  const t = useTranslations('admin.quizzes');
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];

          if (file) importQuiz.mutate(file);

          event.target.value = '';
        }}
      />
      <AdminButton icon={FileUp} disabled={importQuiz.isPending} onClick={() => input.current?.click()}>
        {importQuiz.isPending ? t('importing') : t('import')}
      </AdminButton>
    </>
  );
};

/** What went wrong with the last import, if anything. */
export const ImportQuizNotice = ({ importQuiz }: { importQuiz: ImportQuiz }) => {
  const t = useTranslations('admin.quizzes');
  const { error } = importQuiz;

  if (!importQuiz.isError) return null;

  if (error instanceof QuizFileError) {
    return (
      <Notice tone="danger" title={t('import-failed')}>
        {error.reason === 'json' ? t('import-not-json') : t('import-not-quiz', { field: error.path || '-' })}
      </Notice>
    );
  }

  return <ErrorNotice error={error} />;
};
