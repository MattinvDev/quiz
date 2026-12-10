'use client';

import { ListChecks } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { QuizSummary } from '@/lib/quizzes/dashboard-data';

import Card from '../ui/card';
import EmptyState from '../ui/empty-state';
import PageHeader from '../ui/page-header';
import NewQuizButton from './new-quiz-dialog';
import QuizzesTable from './quizzes-table';

const QuizzesPage = ({ quizzes }: { quizzes: QuizSummary[] }) => {
  const t = useTranslations('admin.quizzes');

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} actions={<NewQuizButton />} />
      <Card flush>
        {quizzes.length === 0 ? (
          <EmptyState icon={ListChecks} title={t('empty-title')} action={<NewQuizButton />}>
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
