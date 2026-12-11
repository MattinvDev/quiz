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

/** One answer on the big screen: a glass card with its letter, and at the reveal the share of teams that picked it. */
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
      <span className={bemClassName('text')}>{text}</span>
      {reveal && (
        <span className={bemClassName('votes')}>
          {reveal.correct && <Check className={bemClassName('check')} aria-hidden="true" />}
          <span className={bemClassName('share')}>
            <strong>{Math.round(reveal.share * 100)}%</strong>
            <span>{t('votes', { count: reveal.votes })}</span>
          </span>
        </span>
      )}
    </li>
  );
};

export default ScreenAnswer;
