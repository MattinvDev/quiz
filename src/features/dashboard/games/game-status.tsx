import { useTranslations } from 'next-intl';

import type { GameStatus as Status } from '@/lib/quizzes/dashboard-data';

import Pill from '../ui/pill';

const GameStatus = ({ status }: { status: Status }) => {
  const t = useTranslations('admin.game-status');

  if (status === 'running')
    return (
      <Pill tone="success" dot>
        {t('running')}
      </Pill>
    );
  if (status === 'lobby') return <Pill tone="accent">{t('lobby')}</Pill>;

  return <Pill>{t('finished')}</Pill>;
};

export default GameStatus;
