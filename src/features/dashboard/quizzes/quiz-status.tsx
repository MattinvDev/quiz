import { useTranslations } from 'next-intl';

import type { QuizSummary } from '@/lib/quizzes/dashboard-data';

import Pill from '../ui/pill';

const QuizStatus = ({ quiz }: { quiz: QuizSummary }) => {
  const t = useTranslations('admin.quiz-status');

  if (quiz.openGameId)
    return (
      <Pill tone="success" dot>
        {t('game-open')}
      </Pill>
    );
  if (quiz.questionCount === 0) return <Pill>{t('empty')}</Pill>;
  if (quiz.incompleteCount > 0) return <Pill tone="warning">{t('incomplete', { count: quiz.incompleteCount })}</Pill>;

  return <Pill tone="accent">{t('ready')}</Pill>;
};

export default QuizStatus;
