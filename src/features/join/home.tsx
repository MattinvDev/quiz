'use client';

import { LayoutDashboard, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import CodeInput, { CODE_LENGTH } from './code-input';
import GlitchWord from './glitch-word';
import PlayerLayout from './player-layout';

import './home.scss';

/** The text of a rich-text tag's content (the title's `<word>` holds plain text). */
const plainText = (chunks: ReactNode) =>
  (Array.isArray(chunks) ? chunks : [chunks]).filter((chunk): chunk is string => typeof chunk === 'string').join('');

/** Landing page: players type the game code; the top bar's button takes hosts to sign-up or their dashboard. */
const Home = ({ signedIn }: { signedIn: boolean }) => {
  const { bemClassName } = useBem('home');
  const t = useTranslations('home');
  const router = useRouter();
  const [code, setCode] = useState('');

  return (
    <PlayerLayout
      aside={
        <Link href={signedIn ? '/dashboard' : '/sign-up'} className="player__top-link player__top-link--primary">
          {signedIn ? <LayoutDashboard aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {signedIn ? t('dashboard') : t('host')}
        </Link>
      }>
      <h1 className="player__title">
        {t.rich('title', { word: (chunks) => <GlitchWord>{plainText(chunks)}</GlitchWord> })}
      </h1>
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

      {!signedIn && (
        <p className={bemClassName('sign-in')}>
          {t('signin-prompt')} <Link href="/sign-in">{t('sign-in')}</Link>
        </p>
      )}
    </PlayerLayout>
  );
};

export default Home;
