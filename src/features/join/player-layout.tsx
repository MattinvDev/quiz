'use client';

import { Zap } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';

import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';

import './player-layout.scss';

type PlayerLayoutProps = {
  /** Right side of the top bar: a sign-in link, a back button. */
  aside?: ReactNode;
  children: ReactNode;
};

/**
 * Frame of the pages a player sees before the game (home, join): the animated quiz background, a top bar with the
 * logo, and a centred column. Its stylesheet also holds the shared pieces (`player__card`, `player__button`, ...).
 */
const PlayerLayout = ({ aside, children }: PlayerLayoutProps) => {
  const { bemClassName } = useBem('player');

  return (
    <QuizPage>
      <div className={bemClassName()}>
        <header className={bemClassName('top')}>
          <Link href="/" className={bemClassName('logo')}>
            <span className={bemClassName('logo-mark')}>
              <Zap aria-hidden="true" />
            </span>
            Quiz
          </Link>
          {aside}
        </header>
        <main className={bemClassName('main')}>{children}</main>
      </div>
    </QuizPage>
  );
};

export default PlayerLayout;
