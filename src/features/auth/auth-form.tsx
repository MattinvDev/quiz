'use client';

import { ArrowRight, Music, Shuffle, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useId, useState } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import { authClient } from '@/lib/auth/auth-client';
import { useBem } from '@/shared/hooks/useBem';

import './auth-form.scss';

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up';
};

/** Only same-site paths, so `?next=` can't send people to another site after signing in. */
const safeNext = (next: string | null) => (next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard');

const FEATURES = [
  { key: 'phones', icon: Smartphone },
  { key: 'personal', icon: Music },
  { key: 'twists', icon: Shuffle },
] as const;

/**
 * Sign in and create account, on the player frame: what the app does on the left (on a phone only its title, above the
 * form), the form in a glass card on the right.
 */
const AuthForm = ({ mode }: AuthFormProps) => {
  const { bemClassName, bemClassNames } = useBem('auth');
  const t = useTranslations('auth');
  const router = useRouter();
  const id = useId();
  const next = safeNext(useSearchParams().get('next'));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const isSignUp = mode === 'sign-up';
  const otherHref = `/${isSignUp ? 'sign-in' : 'sign-up'}${next === '/dashboard' ? '' : `?next=${encodeURIComponent(next)}`}`;

  const submit = async () => {
    setIsPending(true);
    setError(undefined);

    const { error: authError } = isSignUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });

    setIsPending(false);

    if (authError) {
      setError(authError.message ?? authError.statusText);
      return;
    }

    router.push(next);
    router.refresh();
  };

  const field = (
    key: 'name' | 'email' | 'password',
    value: string,
    onChange: (value: string) => void,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    hint?: string,
  ) => (
    <div className={bemClassName('field')}>
      <label htmlFor={`${id}-${key}`} className={bemClassName('label')}>
        {t(key)}
      </label>
      <input
        id={`${id}-${key}`}
        className={bemClassName('input')}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-${key}-hint` : undefined}
        required
        {...props}
      />
      {hint && (
        <span id={`${id}-${key}-hint`} className="player__hint">
          {hint}
        </span>
      )}
    </div>
  );

  return (
    <PlayerLayout
      mainClassName={bemClassName()}
      aside={
        <Link href="/" className="player__top-link">
          {t('join-game')}
          <ArrowRight aria-hidden="true" />
        </Link>
      }>
      <div className={bemClassName('grid')}>
        <section className={bemClassName('pitch')}>
          <p className="player__eyebrow">{t('eyebrow')}</p>
          <h1 className={bemClassName('title')}>{t('pitch-title')}</h1>
          <ul className={bemClassName('features')}>
            {FEATURES.map(({ key, icon: Icon }) => (
              <li key={key} className={bemClassName('feature')}>
                <span className={bemClassName('feature-icon')}>
                  <Icon aria-hidden="true" />
                </span>
                <span>
                  <strong>{t(`feature-${key}`)}</strong>
                  <span className={bemClassName('feature-body')}>{t(`feature-${key}-body`)}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className={bemClassName('preview')} aria-hidden="true">
            <span className={bemClassName('preview-question')} />
            <span className={bemClassName('preview-answers')}>
              {['A', 'B', 'C', 'D'].map((letter) => (
                <span key={letter} className={bemClassNames(bemClassName('preview-answer'))}>
                  <span className="player__badge">{letter}</span>
                </span>
              ))}
            </span>
          </div>
        </section>

        <form
          className={bemClassNames('player__card', bemClassName('card'))}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}>
          <h2 className={bemClassName('card-title')}>{t(isSignUp ? 'create-title' : 'welcome-back')}</h2>
          {isSignUp && field('name', name, setName, { autoComplete: 'name', maxLength: 100 })}
          {field('email', email, setEmail, { type: 'email', autoComplete: 'email' })}
          {field(
            'password',
            password,
            setPassword,
            {
              type: 'password',
              autoComplete: isSignUp ? 'new-password' : 'current-password',
              minLength: isSignUp ? 10 : undefined,
            },
            isSignUp ? t('password-hint') : undefined,
          )}
          {!isSignUp && (
            <Link href="/forgot-password" className={bemClassName('forgot')}>
              {t('forgot')}
            </Link>
          )}
          {error && (
            <p role="alert" className="player__error">
              {t('failed', { message: error })}
            </p>
          )}
          <button type="submit" className="player__button" disabled={isPending}>
            {t(mode)}
          </button>
          <p className={bemClassName('switch')}>
            {isSignUp ? t('have-account') : t('no-account')}{' '}
            <Link href={otherHref}>{t(isSignUp ? 'sign-in' : 'sign-up')}</Link>
          </p>
        </form>
      </div>
    </PlayerLayout>
  );
};

export default AuthForm;
