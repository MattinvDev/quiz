import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './screen-answer.scss';

type ScreenAnswerProps = {
  text: string;
  answerIndex: number;
  /** Set once the answers are revealed. */
  reveal?: { correct: boolean; votes: number; share: number };
};

/** One answer on the big screen: a glass card with its letter, and at the reveal its votes. */
const ScreenAnswer = ({ text, answerIndex, reveal }: ScreenAnswerProps) => {
  const { bemClassName, bemClassNames } = useBem('screen-answer');
  const t = useTranslations('quiz.screen');

  return (
    <li
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'correct', !!reveal?.correct),
        bemClassName(null, 'other', !!reveal && !reveal.correct),
      )}>
      <span className={bemClassName('letter')} aria-hidden="true">
        {String.fromCharCode(65 + answerIndex)}
      </span>
      <span className={bemClassName('body')}>
        <span className={bemClassName('text')}>{text}</span>
        {reveal && (
          <span className={bemClassName('bar')} aria-hidden="true">
            <span style={{ inlineSize: `${Math.round(reveal.share * 100)}%` }} />
          </span>
        )}
      </span>
      {reveal && (
        <span className={bemClassName('votes')}>
          <span className="sr-only">{t('votes', { count: reveal.votes })}</span>
          <span aria-hidden="true">{reveal.votes}</span>
          {reveal.correct && <Check aria-hidden="true" />}
        </span>
      )}
    </li>
  );
};

export default ScreenAnswer;
