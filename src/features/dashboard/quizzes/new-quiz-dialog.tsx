'use client';

import { useMutation } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import { createdSchema } from '@/types/editor';

import AdminButton from '../ui/admin-button';
import { InputField } from '../ui/field';
import { ErrorNotice } from '../ui/notice';
import LanguagePicker from './language-picker';

/** "New quiz" button with a dialog asking for a title and languages; opens the editor when created. */
const NewQuizButton = ({ variant = 'primary' }: { variant?: 'primary' | 'secondary' }) => {
  const t = useTranslations('admin.new-quiz');
  const tCommon = useTranslations('admin.common');
  const locale = useLocale();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState('');
  const [languages, setLanguages] = useState([locale]);
  const [open, setOpen] = useState(false);
  const create = useMutation({
    mutationFn: () => apiRequest('/api/quizzes', createdSchema, { method: 'POST', body: { title, languages } }),
    onSuccess: ({ id }) => router.push(`/dashboard/quizzes/${id}`),
  });

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <>
      <AdminButton variant={variant} icon={Plus} onClick={() => setOpen(true)}>
        {t('button')}
      </AdminButton>
      <dialog ref={dialog} className="admin-dialog" onClose={() => setOpen(false)}>
        <form
          className="admin-dialog__form"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}>
          <h2 className="admin-dialog__title">{t('title')}</h2>
          <InputField
            label={t('name')}
            placeholder={t('name-placeholder')}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            required
            autoFocus
          />
          <div className="admin-field">
            <span className="admin-field__label">{t('languages')}</span>
            <LanguagePicker value={languages} onChange={setLanguages} />
            <span className="admin-field__hint">{t('languages-hint')}</span>
          </div>
          {create.isError && <ErrorNotice error={create.error} />}
          <div className="admin-dialog__actions">
            <AdminButton onClick={() => setOpen(false)}>{tCommon('cancel')}</AdminButton>
            <AdminButton type="submit" variant="primary" disabled={create.isPending || !title.trim()}>
              {t('create')}
            </AdminButton>
          </div>
        </form>
      </dialog>
    </>
  );
};

export default NewQuizButton;
