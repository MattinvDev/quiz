'use client';

import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import CodeInput, { CODE_LENGTH } from './code-input';
import PlayerLayout from './player-layout';

import './home.scss';

/** Landing page: players type the game code; hosts get a small way in to sign up or open their dashboard. */
const Home = ({ signedIn }: { signedIn: boolean }) => {
  const { bemClassName } = useBem('home');
  const t = useTranslations('home');
  const router = useRouter();
  const [code, setCode] = useState('');

  return (
    <PlayerLayout
      aside={
        <Link href={signedIn ? '/dashboard' : '/sign-in'} className="player__top-link">
          {signedIn ? t('dashboard') : t('sign-in')}
        </Link>
      }>
      <h1 className="player__title">{t('title')}</h1>
      <p className={`player__intro ${bemClassName('intro')}`}>{t('intro')}</p>

      <form
        className="player__card"
        onSubmit={(event) => {
          event.preventDefault();

          if (code.length === CODE_LENGTH) router.push(`/join/${code}`);
        }}>
        <CodeInput label={t('code-label')} value={code} onChange={setCode} />
        <button type="submit" className="player__button" disabled={code.length < CODE_LENGTH}>
          {t('join')}
        </button>
        <p className="player__hint">{t('code-hint')}</p>
      </form>

      <Link href={signedIn ? '/dashboard' : '/sign-up'} className={bemClassName('host')}>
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
    </PlayerLayout>
  );
};

export default Home;
