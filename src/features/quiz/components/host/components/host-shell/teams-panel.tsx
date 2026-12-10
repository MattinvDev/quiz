import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';

import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useBem } from '@/shared/hooks/useBem';

/** The teams by score; while a question runs, a tick shows who has answered. */
const TeamsPanel = () => {
  const { bemClassName, bemClassNames } = useBem('host-teams');
  const t = useTranslations('quiz.host-panel');
  const { clientSessions, currentAnswers, serverSession } = useQuizHostContext();
  const isAnswering = !!serverSession?.currentQuestionEndTime && !serverSession.showAnswers;
  const answered = useMemo(() => new Set(currentAnswers?.map(({ clientId }) => clientId)), [currentAnswers]);
  const teams = useMemo(
    () => [...(clientSessions ?? [])].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
    [clientSessions],
  );
  const total = teams.length;
  const answeredCount = teams.filter(({ id }) => answered.has(id)).length;

  return (
    <section className="host__panel" aria-label={t('teams')}>
      <h2 className="host__panel-title">
        {isAnswering ? t('answered', { count: answeredCount, total }) : t('teams-count', { count: total })}
      </h2>
      {total === 0 ? (
        <p className="host__muted">{t('no-teams', { code: serverSession?.joinCode ?? '' })}</p>
      ) : (
        <ul className={bemClassName()}>
          {teams.map(({ id, name, score }) => (
            <li key={id} className={bemClassName('item')}>
              {isAnswering && (
                <span
                  className={bemClassNames(bemClassName('tick'), bemClassName('tick', 'done', answered.has(id)))}
                  aria-label={answered.has(id) ? t('has-answered') : t('not-answered')}>
                  <Check aria-hidden="true" />
                </span>
              )}
              <span className={bemClassName('name')}>{name}</span>
              <span className={bemClassName('score')}>{score}</span>
            </li>
          ))}
        </ul>
      )}
      {isAnswering && total > 0 && (
        <div className="host__progress" aria-hidden="true">
          <span style={{ inlineSize: `${(answeredCount / total) * 100}%` }} />
        </div>
      )}
    </section>
  );
};

export default TeamsPanel;
