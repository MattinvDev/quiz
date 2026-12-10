'use client';

import { Gamepad2, ListChecks, MessageCircleQuestion, Sparkles, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { GameSummary, QuizSummary } from '@/lib/quizzes/dashboard-data';

import GamesTable from '../games/games-table';
import NewQuizButton from '../quizzes/new-quiz-dialog';
import QuizzesTable from '../quizzes/quizzes-table';
import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import EmptyState from '../ui/empty-state';
import PageHeader from '../ui/page-header';
import Stat from '../ui/stat';

type OverviewProps = {
  userName: string;
  quizzes: QuizSummary[];
  recentGames: GameSummary[];
  stats: { quizzes: number; questions: number; gamesPlayed: number; teams: number };
};

const RECENT_QUIZZES = 5;

const Overview = ({ userName, quizzes, recentGames, stats }: OverviewProps) => {
  const t = useTranslations('admin.overview');

  return (
    <>
      <PageHeader
        title={t('title', { name: userName.split(' ')[0] })}
        description={t('description')}
        actions={<NewQuizButton />}
      />
      <div className="admin-stats">
        <Stat icon={ListChecks} value={stats.quizzes} label={t('stat-quizzes')} />
        <Stat icon={MessageCircleQuestion} value={stats.questions} label={t('stat-questions')} />
        <Stat icon={Gamepad2} value={stats.gamesPlayed} label={t('stat-games')} />
        <Stat icon={Users} value={stats.teams} label={t('stat-teams')} />
      </div>
      <div className="admin-stack">
        <Card
          title={t('quizzes')}
          flush
          actions={
            quizzes.length > RECENT_QUIZZES && (
              <AdminButton size="sm" variant="ghost" href="/dashboard/quizzes">
                {t('view-all')}
              </AdminButton>
            )
          }>
          {quizzes.length === 0 ? (
            <EmptyState icon={Sparkles} title={t('empty-title')} action={<NewQuizButton />}>
              {t('empty-body')}
            </EmptyState>
          ) : (
            <QuizzesTable quizzes={quizzes.slice(0, RECENT_QUIZZES)} />
          )}
        </Card>
        {recentGames.length > 0 && (
          <Card
            title={t('recent-games')}
            flush
            actions={
              <AdminButton size="sm" variant="ghost" href="/dashboard/games">
                {t('view-all')}
              </AdminButton>
            }>
            <GamesTable games={recentGames} />
          </Card>
        )}
      </div>
    </>
  );
};

export default Overview;
