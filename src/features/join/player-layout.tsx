'use client';

import Link from 'next/link';
import { ReactNode } from 'react';

import LogoMark from '@/components/logo-mark/logo-mark';
import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';

import './player-layout.scss';

type PlayerLayoutProps = {
  /** Right side of the top bar: a sign-in link, a back button. */
  aside?: ReactNode;
  /** Off during a game, so a tap on the logo can't take a team out of it. */
  logoLink?: boolean;
  /**
   * Once a team is in a game: the quiz's name takes the place of the logo and app name, so the game is the focus (and
   * a tap can't leave it).
   */
  title?: string;
  /** Extra class on `<main>`, for pages that lay it out differently (the question screen). */
  mainClassName?: string;
  children: ReactNode;
};

/**
 * Frame of the pages a player sees (home, join, the question screen): the animated quiz background, a top bar with the
 * logo, and a centred column. Its stylesheet also holds the shared pieces (`player__card`, `player__button`, ...).
 */
const PlayerLayout = ({ aside, logoLink = true, title, mainClassName, children }: PlayerLayoutProps) => {
  const { bemClassName, bemClassNames } = useBem('player');
  const logo = (
    <>
      <LogoMark variant="bare" className={bemClassName('logo-mark')} />
      <span className={bemClassName('logo-name')}>Quizzy Battles</span>
    </>
  );

  return (
    <QuizPage>
      <div className={bemClassName()}>
        <header className={bemClassName('top')}>
          {title ? (
            <span className={bemClassNames(bemClassName('logo'), bemClassName('logo', 'title'))}>{title}</span>
          ) : logoLink ? (
            <Link href="/" className={bemClassName('logo')}>
              {logo}
            </Link>
          ) : (
            <span className={bemClassName('logo')}>{logo}</span>
          )}
          {aside}
        </header>
        <main className={bemClassNames(bemClassName('main'), mainClassName)}>{children}</main>
      </div>
    </QuizPage>
  );
};

export default PlayerLayout;
