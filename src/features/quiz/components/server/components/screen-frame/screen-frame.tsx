import { ReactNode } from 'react';

import LogoMark from '@/components/logo-mark/logo-mark';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';

import './screen-frame.scss';

type ScreenFrameProps = {
  /** Left of the top bar, next to the logo mark: the quiz title or the question number. */
  label?: ReactNode;
  /** Right of the top bar: a status pill. */
  aside?: ReactNode;
  /** Pauses the animated background, e.g. while a video plays. */
  freezeBackground?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Frame of the big screen (lobby, questions, teams): the animated background in the quiz's colour, a top bar and a 16:9-friendly
 * stage. Sizes follow `--u`, one hundredth of the usable width, so the screen looks the same on any TV.
 */
const ScreenFrame = ({ label, aside, freezeBackground, className, children }: ScreenFrameProps) => {
  const { bemClassName, bemClassNames } = useBem('screen');

  return (
    <QuizPage freezeBackground={freezeBackground}>
      <div className={bemClassNames(bemClassName(), className)}>
        <header className={bemClassName('top')}>
          <span className={bemClassName('label')}>
            <span className={bemClassName('logo-mark')}>
              <LogoMark />
            </span>
            {label}
          </span>
          {aside}
        </header>
        <main className={bemClassName('main')}>{children}</main>
      </div>
    </QuizPage>
  );
};

export default ScreenFrame;
