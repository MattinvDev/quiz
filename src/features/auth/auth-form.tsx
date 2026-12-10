'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import QuizPage from '@/features/quiz/components/shared/main/quiz-page/quiz-page';
import { authClient } from '@/lib/auth/auth-client';
import Button from '@components/button/Button';
import { TextField } from '@components/form-field/form-field';
import Container from '@components/main/page/components/container';
import TextBlock from '@components/text-block/text-block';

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up';
};

/** Only same-site paths, so `?next=` can't send people to another site after signing in. */
const safeNext = (next: string | null) => (next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard');

const AuthForm = ({ mode }: AuthFormProps) => {
  const t = useTranslations('auth');
  const router = useRouter();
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

  return (
    <QuizPage>
      <Container flex centered>
        <TextBlock title={t(mode)} centered />
        <div className="panel">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}>
            {isSignUp && (
              <TextField
                label={t('name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            )}
            <TextField
              label={t('email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <TextField
              label={t('password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              minLength={isSignUp ? 10 : undefined}
              hint={isSignUp ? t('password-hint') : undefined}
              required
            />
            {error && <p role="alert">{t('failed', { message: error })}</p>}
            <Button type="submit" disabled={isPending}>
              {t(mode)}
            </Button>
          </form>
          <p>
            {isSignUp ? t('have-account') : t('no-account')}{' '}
            <Link href={otherHref}>{t(isSignUp ? 'sign-in' : 'sign-up')}</Link>
          </p>
        </div>
      </Container>
    </QuizPage>
  );
};

export default AuthForm;
