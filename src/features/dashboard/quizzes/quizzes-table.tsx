'use client';

import { Download, Pencil, Play } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';

import type { QuizSummary } from '@/lib/quizzes/dashboard-data';

import { useStartGame } from '../hooks/use-game-actions';
import { useExportQuiz } from '../hooks/use-quiz-file';
import AdminButton from '../ui/admin-button';
import { ErrorNotice, Notice } from '../ui/notice';
import QuizStatus from './quiz-status';

const QuizzesTable = ({ quizzes }: { quizzes: QuizSummary[] }) => {
  const t = useTranslations('admin.quizzes');
  const format = useFormatter();
  const startGame = useStartGame();
  const exportQuiz = useExportQuiz();

  return (
    <>
      {startGame.isError && <ErrorNotice error={startGame.error} />}
      {exportQuiz.isError && <ErrorNotice error={exportQuiz.error} />}
      {!!exportQuiz.data && <Notice tone="warning">{t('export-left-out', { count: exportQuiz.data })}</Notice>}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t('col-quiz')}</th>
              <th>{t('col-questions')}</th>
              <th>{t('col-languages')}</th>
              <th>{t('col-status')}</th>
              <th>{t('col-updated')}</th>
              <th>
                <span className="sr-only">{t('col-actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {quizzes.map((quiz) => (
              <tr key={quiz.id}>
                <td>
                  <Link href={`/dashboard/quizzes/${quiz.id}`} className="admin-table__primary">
                    {quiz.title}
                  </Link>
                </td>
                <td>
                  {quiz.questionCount}
                  {quiz.videoCount > 0 && (
                    <span className="admin-table__muted"> · {t('videos', { count: quiz.videoCount })}</span>
                  )}
                </td>
                <td className="admin-table__muted">{quiz.languages.map((code) => code.toUpperCase()).join(' · ')}</td>
                <td>
                  <QuizStatus quiz={quiz} />
                </td>
                <td className="admin-table__muted">{format.relativeTime(new Date(quiz.updatedAt))}</td>
                <td>
                  <div className="admin-table__actions">
                    <AdminButton
                      size="sm"
                      variant="ghost"
                      icon={Download}
                      iconOnly
                      label={t('export', { title: quiz.title })}
                      disabled={exportQuiz.isPending}
                      onClick={() => exportQuiz.mutate(quiz.id)}
                    />
                    <AdminButton size="sm" variant="ghost" icon={Pencil} href={`/dashboard/quizzes/${quiz.id}`}>
                      {t('edit')}
                    </AdminButton>
                    {quiz.openGameId ? (
                      <AdminButton size="sm" icon={Play} href={`/games/${quiz.openGameId}/host`}>
                        {t('resume')}
                      </AdminButton>
                    ) : (
                      <AdminButton
                        size="sm"
                        icon={Play}
                        onClick={() => startGame.mutate(quiz.id)}
                        disabled={startGame.isPending || quiz.questionCount === 0 || quiz.incompleteCount > 0}>
                        {t('start')}
                      </AdminButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default QuizzesTable;
