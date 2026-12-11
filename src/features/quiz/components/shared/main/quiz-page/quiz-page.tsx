'use client';

import React, { PropsWithChildren } from 'react';

import { QuizThemeEnum } from '@/enums/quiz-theme';
import { useBem } from '@/shared/hooks/useBem';
import { DEFAULT_QUIZ_BACKGROUND, isLightQuizBackground, quizThemeStyle } from '@/types/quiz-backgrounds';
import Page from '@components/main/page/page';

import '../../../../styling/quiz-variables.scss';
import { useQuizBackground } from './quiz-background';

import './quiz-page.scss';

type QuizPageProps = {
  className?: string;
  /** A fixed theme; without one the page takes the quiz's theme (night blue outside a game). */
  theme?: QuizThemeEnum;
  /** Pauses the animated background (blobs, shine, backdrop blur) to save resources, e.g. while a video is playing. */
  freezeBackground?: boolean;
};

const QuizPage = ({ children, className, theme, freezeBackground = false }: PropsWithChildren<QuizPageProps>) => {
  const { bemClassName, bemClassNames } = useBem('quiz');
  const background = useQuizBackground() ?? DEFAULT_QUIZ_BACKGROUND;
  const style = theme === undefined ? quizThemeStyle(background) : undefined;
  return (
    <Page variant="quiz">
      <div
        className={bemClassNames(
          bemClassName(),
          theme ?? QuizThemeEnum.Blue,
          bemClassName(null, 'frozen', freezeBackground),
          bemClassName(null, 'light', theme === undefined && isLightQuizBackground(background)),
          className,
        )}
        style={style}>
        {/* Animated background blobs as real elements (rather than a single pseudo-element whose
            `background-position` is animated) so each blob's blur can be composited once by the GPU
            and only moved via `transform`, instead of being re-rasterized every animation frame. */}
        <div className={bemClassName('blob-wrapper')} aria-hidden="true">
          <span className={bemClassNames(bemClassName('blob'), bemClassName('blob', '1'))} />
          <span className={bemClassNames(bemClassName('blob'), bemClassName('blob', '2'))} />
          <span className={bemClassNames(bemClassName('blob'), bemClassName('blob', '3'))} />
          <span className={bemClassNames(bemClassName('blob'), bemClassName('blob', '4'))} />
          <span className={bemClassNames(bemClassName('blob'), bemClassName('blob', '5'))} />
        </div>
        {children}
      </div>
    </Page>
  );
};

export default QuizPage;
