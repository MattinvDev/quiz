'use client';

import { ArrowRight, Sparkles, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { useBem } from '@/shared/hooks/useBem';

import CodeInput, { CODE_LENGTH } from './code-input';

import './home.scss';

/** Landing page: players type the game code; hosts get a small way in to sign up or open their dashboard. */
const Home = ({ signedIn }: { signedIn: boolean }) => {
  const { bemClassName } = useBem('home');
  const t = useTranslations('home');
  const router = useRouter();
  const [code, setCode] = useState('');
  const hostHref = signedIn ? '/dashboard' : '/sign-up';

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
          <Link href={signedIn ? '/dashboard' : '/sign-in'} className={bemClassName('top-link')}>
            {signedIn ? t('dashboard') : t('sign-in')}
          </Link>
        </header>

        <main className={bemClassName('main')}>
          <h1 className={bemClassName('title')}>{t('title')}</h1>
          <p className={bemClassName('intro')}>{t('intro')}</p>

          <form
            className={bemClassName('card')}
            onSubmit={(event) => {
              event.preventDefault();

              if (code.length === CODE_LENGTH) router.push(`/join/${code}`);
            }}>
            <CodeInput label={t('code-label')} value={code} onChange={setCode} />
            <button type="submit" className={bemClassName('join')} disabled={code.length < CODE_LENGTH}>
              {t('join')}
            </button>
            <p className={bemClassName('hint')}>{t('code-hint')}</p>
          </form>

          <Link href={hostHref} className={bemClassName('host')}>
            <span className={bemClassName('host-icon')}>
              <Sparkles aria-hidden="true" />
            </span>
            <span className={bemClassName('host-text')}>
              <strong>{t('host-title')}</strong> {t('host-text')}
            </span>
            <span className={bemClassName('host-cta')}>
              {signedIn ? t('host-cta-signed-in') : t('host-cta')}
              <ArrowRight aria-hidden="true" />
            </span>
          </Link>
        </main>
      </div>
    </QuizPage>
  );
};

export default Home;
