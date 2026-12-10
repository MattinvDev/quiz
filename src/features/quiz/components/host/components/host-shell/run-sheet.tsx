import { Check, Clapperboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import { QuestionEnum } from '@/enums/quiz-question';
import useQuizHostContext from '@/features/quiz/components/host/context/use-quiz-host-context';
import { useBem } from '@/shared/hooks/useBem';

/** Every question of the quiz: done, current or still to come. */
const RunSheet = () => {
  const { bemClassName, bemClassNames } = useBem('host-run');
  const t = useTranslations('quiz.host-panel');
  const { questions, serverSession } = useQuizHostContext();
  const current = serverSession?.currentQuestion ?? 0;

  return (
    <section className="host__panel" aria-label={t('run-sheet')}>
      <h2 className="host__panel-title">{t('run-sheet')}</h2>
      <ol className={bemClassName()}>
        {questions?.map(({ id, text, type }) => {
          const status = id < current ? 'done' : id === current ? 'current' : 'next';

          return (
            <li
              key={id}
              className={bemClassNames(bemClassName('item'), bemClassName('item', status))}
              aria-current={status === 'current' ? 'step' : undefined}>
              <span className={bemClassName('number')}>{status === 'done' ? <Check aria-hidden="true" /> : id}</span>
              <span className={bemClassName('text')}>{text}</span>
              {type === QuestionEnum.Video && (
                <Clapperboard className={bemClassName('type')} aria-label={t('type-video')} />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default RunSheet;
