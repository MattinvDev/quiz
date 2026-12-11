'use client';

import { ListChecks } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { QuizSummary } from '@/lib/quizzes/dashboard-data';

import { useImportQuiz } from '../hooks/use-quiz-file';
import Card from '../ui/card';
import EmptyState from '../ui/empty-state';
import PageHeader from '../ui/page-header';
import { ImportQuizButton, ImportQuizNotice } from './import-quiz';
import NewQuizButton from './new-quiz-dialog';
import QuizzesTable from './quizzes-table';

const QuizzesPage = ({ quizzes }: { quizzes: QuizSummary[] }) => {
  const t = useTranslations('admin.quizzes');
  const importQuiz = useImportQuiz();
  const actions = (
    <>
      <ImportQuizButton importQuiz={importQuiz} />
      <NewQuizButton />
    </>
  );

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} actions={actions} />
      <ImportQuizNotice importQuiz={importQuiz} />
      <Card flush>
        {quizzes.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title={t('empty-title')}
            action={<div className="admin-table__actions">{actions}</div>}>
            {t('empty-body')}
          </EmptyState>
        ) : (
          <QuizzesTable quizzes={quizzes} />
        )}
      </Card>
    </>
  );
};

export default QuizzesPage;
