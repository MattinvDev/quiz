import { useTranslations } from 'next-intl';
import React from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './question-header.scss';

type QuestionHeaderProps = {
  indicationNr?: number;
  text?: string;
};

const QuestionHeader = ({ indicationNr, text }: QuestionHeaderProps) => {
  const t = useTranslations('quiz.question');
  const { bemClassName } = useBem('question-header');

  return (
    <div className={bemClassName()}>
      <div className={bemClassName('information')}>
        <h4>{t('question', { indicationNr: indicationNr ?? 1 })}</h4>
      </div>

      <p>{text}</p>
    </div>
  );
};

export default QuestionHeader;
