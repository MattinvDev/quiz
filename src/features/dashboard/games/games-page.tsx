'use client';

import { Gamepad2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { GameSummary } from '@/lib/quizzes/dashboard-data';

import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import EmptyState from '../ui/empty-state';
import PageHeader from '../ui/page-header';
import GamesTable from './games-table';

const GamesPage = ({ games }: { games: GameSummary[] }) => {
  const t = useTranslations('admin.games');
  const open = games.filter(({ status }) => status !== 'finished');
  const finished = games.filter(({ status }) => status === 'finished');

  if (games.length === 0) {
    return (
      <>
        <PageHeader title={t('title')} description={t('description')} />
        <Card>
          <EmptyState
            icon={Gamepad2}
            title={t('empty-title')}
            action={<AdminButton href="/dashboard/quizzes">{t('to-quizzes')}</AdminButton>}>
            {t('empty-body')}
          </EmptyState>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <div className="admin-stack">
        {open.length > 0 && (
          <Card title={t('open')} flush>
            <GamesTable games={open} />
          </Card>
        )}
        {finished.length > 0 && (
          <Card title={t('history')} flush>
            <GamesTable games={finished} />
          </Card>
        )}
      </div>
    </>
  );
};

export default GamesPage;
