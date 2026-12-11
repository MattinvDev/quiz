'use client';

import { KeyRound, Save, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { authClient } from '@/lib/auth/auth-client';

import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import { InputField } from '../ui/field';
import { Notice } from '../ui/notice';
import PageHeader from '../ui/page-header';

import './account-page.scss';

const MIN_PASSWORD = 10; // emailAndPassword.minPasswordLength in src/lib/auth/auth.ts

type Status = { tone: 'success' | 'danger'; message: string } | undefined;

/**
 * The signed-in user's own details: their name, and their password (the current one is asked first; saving signs the
 * account out on every other device). The email address is shown but can't be changed here.
 */
const AccountPage = ({ user }: { user: { name: string; email: string } }) => {
  const t = useTranslations('admin.account');
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState<Status>();
  const [savingName, setSavingName] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<Status>();
  const [savingPassword, setSavingPassword] = useState(false);
  const trimmedName = name.trim();

  /** Better Auth's error codes for the mistakes people make here, in their language; anything else as it comes. */
  const failure = (error: { code?: string; message?: string; statusText: string }) => {
    if (error.code === 'INVALID_PASSWORD') return t('wrong-password');
    if (error.code === 'PASSWORD_TOO_SHORT') return t('password-hint', { min: MIN_PASSWORD });

    return t('failed', { message: error.message ?? error.statusText });
  };

  const saveName = async () => {
    setSavingName(true);
    setNameStatus(undefined);
    const { error } = await authClient.updateUser({ name: trimmedName });
    setSavingName(false);

    if (error) {
      setNameStatus({ tone: 'danger', message: failure(error) });
      return;
    }

    setName(trimmedName);
    setNameStatus({ tone: 'success', message: t('name-saved') });
    router.refresh(); // the sidebar shows the name
  };

  const savePassword = async () => {
    if (next !== repeat) {
      setPasswordStatus({ tone: 'danger', message: t('mismatch') });
      return;
    }

    setSavingPassword(true);
    setPasswordStatus(undefined);
    const { error } = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setSavingPassword(false);

    if (error) {
      setPasswordStatus({ tone: 'danger', message: failure(error) });
      return;
    }

    setCurrent('');
    setNext('');
    setRepeat('');
    setPasswordStatus({ tone: 'success', message: t('password-saved') });
  };

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <div className="admin-stack account">
        <Card
          title={
            <span className="account__title">
              <UserRound aria-hidden="true" /> {t('profile')}
            </span>
          }>
          <form
            className="account__form"
            onSubmit={(event) => {
              event.preventDefault();
              void saveName();
            }}>
            <InputField
              label={t('name')}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={100}
              required
            />
            <InputField label={t('email')} value={user.email} readOnly disabled hint={t('email-hint')} />
            {nameStatus && <Notice tone={nameStatus.tone}>{nameStatus.message}</Notice>}
            <div className="account__actions">
              <AdminButton
                type="submit"
                variant="primary"
                icon={Save}
                disabled={savingName || !trimmedName || trimmedName === user.name}>
                {t('save-name')}
              </AdminButton>
            </div>
          </form>
        </Card>

        <Card
          title={
            <span className="account__title">
              <KeyRound aria-hidden="true" /> {t('password')}
            </span>
          }>
          <form
            className="account__form"
            onSubmit={(event) => {
              event.preventDefault();
              void savePassword();
            }}>
            {/* Lets password managers tie the new password to this account. */}
            <input type="email" name="username" value={user.email} autoComplete="username" readOnly hidden />
            <InputField
              label={t('current-password')}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              required
            />
            <InputField
              className="account__row-start"
              label={t('new-password')}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={next}
              onChange={(event) => setNext(event.target.value)}
              hint={t('password-hint', { min: MIN_PASSWORD })}
              required
            />
            <InputField
              label={t('repeat-password')}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
              required
            />
            {passwordStatus && <Notice tone={passwordStatus.tone}>{passwordStatus.message}</Notice>}
            <div className="account__actions">
              <AdminButton type="submit" variant="primary" icon={KeyRound} disabled={savingPassword}>
                {t('save-password')}
              </AdminButton>
              <span className="account__muted">{t('other-devices')}</span>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
};

export default AccountPage;
