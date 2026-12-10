'use client';

import { MonitorPlay, Square, Tv } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';

import type { GameSummary } from '@/lib/quizzes/dashboard-data';

import { useEndGame } from '../hooks/use-game-actions';
import AdminButton from '../ui/admin-button';
import ConfirmDialog from '../ui/confirm-dialog';
import { ErrorNotice } from '../ui/notice';
import GameStatus from './game-status';

const GamesTable = ({ games, showQuiz = true }: { games: GameSummary[]; showQuiz?: boolean }) => {
  const t = useTranslations('admin.games');
  const format = useFormatter();
  const endGame = useEndGame();
  const [ending, setEnding] = useState<GameSummary | null>(null);

  return (
    <>
      {endGame.isError && <ErrorNotice error={endGame.error} />}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {showQuiz && <th>{t('col-quiz')}</th>}
              <th>{t('col-code')}</th>
              <th>{t('col-status')}</th>
              <th>{t('col-teams')}</th>
              <th>{t('col-started')}</th>
              <th>
                <span className="sr-only">{t('col-actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {games.map((game) => (
              <tr key={game.id}>
                {showQuiz && (
                  <td>
                    <Link href={`/dashboard/quizzes/${game.quizId}`} className="admin-table__primary">
                      {game.quizTitle}
                    </Link>
                  </td>
                )}
                <td className="admin-table__mono">{game.joinCode}</td>
                <td>
                  <GameStatus status={game.status} />
                </td>
                <td>{game.teamCount}</td>
                <td className="admin-table__muted">
                  {format.dateTime(new Date(game.createdAt), { dateStyle: 'medium', timeStyle: 'short' })}
                </td>
                <td>
                  {game.status !== 'finished' && (
                    <div className="admin-table__actions">
                      <AdminButton size="sm" variant="ghost" icon={Square} onClick={() => setEnding(game)}>
                        {t('end')}
                      </AdminButton>
                      <AdminButton
                        size="sm"
                        variant="ghost"
                        icon={Tv}
                        href={`/games/${game.id}/screen`}
                        target="_blank">
                        {t('big-screen')}
                      </AdminButton>
                      <AdminButton size="sm" icon={MonitorPlay} href={`/games/${game.id}/host`}>
                        {t('host')}
                      </AdminButton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        open={!!ending}
        title={t('end-title', { code: ending?.joinCode ?? '' })}
        confirmLabel={t('end')}
        destructive
        pending={endGame.isPending}
        onClose={() => setEnding(null)}
        onConfirm={() => ending && endGame.mutate(ending.id, { onSettled: () => setEnding(null) })}>
        {t('end-body')}
      </ConfirmDialog>
    </>
  );
};

export default GamesTable;
