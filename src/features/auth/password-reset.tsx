'use client';

import { ArrowLeft, MailCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ReactNode, useId, useState } from 'react';

import PlayerLayout from '@/features/join/player-layout';
import { authClient } from '@/lib/auth/auth-client';
import { useBem } from '@/shared/hooks/useBem';

import './auth-form.scss';
import './password-reset.scss';

/** One glass card on the player frame, in the style of the sign-in form, with a way back to signing in. */
const ResetFrame = ({ title, children }: { title: string; children: ReactNode }) => {
  const t = useTranslations('password-reset');

  return (
    <PlayerLayout
      mainClassName="auth"
      aside={
        <Link href="/sign-in" className="player__top-link">
          <ArrowLeft aria-hidden="true" />
          {t('back')}
        </Link>
      }>
      <div className="player__card auth__card password-reset">
        <h1 className="auth__card-title">{title}</h1>
        {children}
      </div>
    </PlayerLayout>
  );
};

/**
 * Step 1: ask for the email address and send the link. The answer is the same whether the address has an account or
 * not, so the form can't be used to find out who has one.
 */
export const ForgotPassword = () => {
  const t = useTranslations('password-reset');
  const id = useId();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  if (sent)
    return (
      <ResetFrame title={t('sent-title')}>
        <MailCheck className="password-reset__icon" aria-hidden="true" />
        <p className="password-reset__text">{t('sent-body', { email })}</p>
        <p className="player__hint">{t('sent-hint')}</p>
      </ResetFrame>
    );

  return (
    <ResetFrame title={t('forgot-title')}>
      <form
        className="password-reset__form"
        onSubmit={(event) => {
          event.preventDefault();
          setIsPending(true);
          setError(undefined);
          void authClient
            .requestPasswordReset({ email, redirectTo: '/reset-password' })
            .then(({ error: authError }) => {
              setIsPending(false);
              if (authError) setError(authError.message ?? authError.statusText);
              else setSent(true);
            });
        }}>
        <p className="password-reset__text">{t('forgot-body')}</p>
        <div className="auth__field">
          <label htmlFor={`${id}-email`} className="auth__label">
            {t('email')}
          </label>
          <input
            id={`${id}-email`}
            className="auth__input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        {error && (
          <p role="alert" className="player__error">
            {t('failed', { message: error })}
          </p>
        )}
        <button type="submit" className="player__button" disabled={isPending}>
          {t('send')}
        </button>
      </form>
    </ResetFrame>
  );
};

/**
 * Step 2, opened from the email: Better Auth checks the link and sends people here with `?token=`, or with
 * `?error=INVALID_TOKEN` when it expired or was used. Saving signs the account out everywhere.
 */
export const ResetPassword = () => {
  const { bemClassName } = useBem('password-reset');
  const t = useTranslations('password-reset');
  const id = useId();
  const params = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  if (!token || params.get('error'))
    return (
      <ResetFrame title={t('invalid-title')}>
        <p className={bemClassName('text')}>{t('invalid-body')}</p>
        <Link href="/forgot-password" className="player__button password-reset__link-button">
          {t('send-new')}
        </Link>
      </ResetFrame>
    );

  if (done)
    return (
      <ResetFrame title={t('done-title')}>
        <p className={bemClassName('text')}>{t('done-body')}</p>
        <Link href="/sign-in" className="player__button password-reset__link-button">
          {t('sign-in')}
        </Link>
      </ResetFrame>
    );

  return (
    <ResetFrame title={t('reset-title')}>
      <form
        className={bemClassName('form')}
        onSubmit={(event) => {
          event.preventDefault();

          if (password !== repeat) {
            setError(t('mismatch'));
            return;
          }

          setIsPending(true);
          setError(undefined);
          void authClient.resetPassword({ newPassword: password, token }).then(({ error: authError }) => {
            setIsPending(false);
            if (authError) setError(t('failed', { message: authError.message ?? authError.statusText }));
            else setDone(true);
          });
        }}>
        {(['password', 'repeat'] as const).map((key) => (
          <div key={key} className="auth__field">
            <label htmlFor={`${id}-${key}`} className="auth__label">
              {t(key)}
            </label>
            <input
              id={`${id}-${key}`}
              className="auth__input"
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={key === 'password' ? password : repeat}
              onChange={(event) => (key === 'password' ? setPassword : setRepeat)(event.target.value)}
              aria-describedby={key === 'password' ? `${id}-hint` : undefined}
              required
            />
            {key === 'password' && (
              <span id={`${id}-hint`} className="player__hint">
                {t('password-hint')}
              </span>
            )}
          </div>
        ))}
        {error && (
          <p role="alert" className="player__error">
            {error}
          </p>
        )}
        <button type="submit" className="player__button" disabled={isPending}>
          {t('save')}
        </button>
      </form>
    </ResetFrame>
  );
};
