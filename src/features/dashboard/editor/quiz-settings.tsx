'use client';

import { useMutation } from '@tanstack/react-query';
import { Download, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { CSSProperties, useState } from 'react';

import { languageLabel } from '@/i18n/config';
import { apiRequest } from '@/lib/api/client';
import { type EditorQuiz, type ScreenLayout, screenLayouts } from '@/types/editor';
import type { PlotTwistSettings } from '@/types/plot-twists';
import { okResponseSchema } from '@/types/quiz';
import { QUIZ_BACKGROUNDS, type QuizBackground, quizBackgrounds } from '@/types/quiz-backgrounds';

import { useExportQuiz } from '../hooks/use-quiz-file';
import LanguagePicker from '../quizzes/language-picker';
import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import ConfirmDialog from '../ui/confirm-dialog';
import { InputField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';

export type QuizSettingsPatch = {
  title?: string;
  languages?: string[];
  screenLayout?: ScreenLayout;
  background?: QuizBackground;
  plotTwists?: PlotTwistSettings;
};

type QuizSettingsProps = {
  quiz: EditorQuiz;
  gameCount: number;
  onSave: (patch: QuizSettingsPatch) => Promise<unknown>;
};

/** Title, content languages, the background colour, the big-screen layout and deleting the quiz. */
const QuizSettings = ({ quiz, gameCount, onSave }: QuizSettingsProps) => {
  const t = useTranslations('admin.settings-tab');
  const router = useRouter();
  const [title, setTitle] = useState(quiz.title);
  const [languages, setLanguages] = useState(quiz.languages);
  const [screenLayout, setScreenLayout] = useState(quiz.screenLayout);
  const [background, setBackground] = useState(quiz.background);
  const [confirmLanguages, setConfirmLanguages] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useMutation({ mutationFn: onSave });
  const exportQuiz = useExportQuiz();
  const remove = useMutation({
    mutationFn: () => apiRequest(`/api/quizzes/${quiz.id}`, okResponseSchema, { method: 'DELETE' }),
    onSuccess: () => {
      router.push('/dashboard/quizzes');
      router.refresh();
    },
  });
  const removed = quiz.languages.filter((code) => !languages.includes(code));
  const languagesChanged = languages.join() !== quiz.languages.join();

  return (
    <div className="admin-stack quiz-settings">
      {save.isError && <ErrorNotice error={save.error} />}
      {save.isSuccess && <Notice tone="success">{t('saved')}</Notice>}
      <Card title={t('general')}>
        <form
          className="quiz-settings__row"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate({ title: title.trim() });
          }}>
          <InputField
            label={t('title')}
            value={title}
            maxLength={200}
            required
            onChange={(event) => setTitle(event.target.value)}
          />
          <AdminButton
            type="submit"
            variant="primary"
            disabled={save.isPending || !title.trim() || title.trim() === quiz.title}>
            {t('save')}
          </AdminButton>
        </form>
      </Card>
      <Card title={t('languages')}>
        <div className="admin-stack">
          <p className="quiz-settings__muted">{t('languages-body')}</p>
          <LanguagePicker value={languages} onChange={setLanguages} disabled={save.isPending} />
          <div>
            <AdminButton
              variant="primary"
              disabled={save.isPending || !languagesChanged}
              onClick={() => (removed.length > 0 ? setConfirmLanguages(true) : save.mutate({ languages }))}>
              {t('save-languages')}
            </AdminButton>
          </div>
        </div>
      </Card>
      <Card title={t('background')}>
        <div className="admin-stack">
          <p className="quiz-settings__muted">{t('background-body')}</p>
          <fieldset className="quiz-backgrounds" disabled={save.isPending}>
            <legend className="sr-only">{t('background')}</legend>
            {quizBackgrounds.map((key) => (
              <label
                key={key}
                className={`quiz-backgrounds__option${key === background ? ' quiz-backgrounds__option--active' : ''}`}
                style={{ '--swatch': QUIZ_BACKGROUNDS[key] } as CSSProperties}>
                <input
                  type="radio"
                  className="sr-only"
                  name="quiz-background"
                  value={key}
                  checked={key === background}
                  onChange={() => {
                    setBackground(key);
                    save.mutate({ background: key }, { onError: () => setBackground(quiz.background) });
                  }}
                />
                <span className="quiz-backgrounds__swatch" aria-hidden="true" />
                {t(`backgrounds.${key}`)}
              </label>
            ))}
          </fieldset>
        </div>
      </Card>
      <Card title={t('big-screen')}>
        <div className="admin-stack" style={{ '--swatch': QUIZ_BACKGROUNDS[background] } as CSSProperties}>
          <p className="quiz-settings__muted">{t('big-screen-body')}</p>
          <fieldset className="screen-layouts" disabled={save.isPending}>
            <legend className="sr-only">{t('big-screen')}</legend>
            {screenLayouts.map((layout) => (
              <label
                key={layout}
                className={`screen-layouts__option${layout === screenLayout ? ' screen-layouts__option--active' : ''}`}>
                <input
                  type="radio"
                  className="sr-only"
                  name="screen-layout"
                  value={layout}
                  checked={layout === screenLayout}
                  onChange={() => {
                    setScreenLayout(layout);
                    save.mutate({ screenLayout: layout }, { onError: () => setScreenLayout(quiz.screenLayout) });
                  }}
                />
                <span className={`screen-layouts__preview screen-layouts__preview--${layout}`} aria-hidden="true">
                  <span className="screen-layouts__question" />
                  <span className="screen-layouts__answers">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
                <strong>{t(`layout-${layout}`)}</strong>
                <span className="quiz-settings__muted">{t(`layout-${layout}-body`)}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </Card>
      <Card title={t('export')}>
        <div className="admin-stack">
          <div className="quiz-settings__row">
            <p className="quiz-settings__muted">{t('export-body')}</p>
            <AdminButton icon={Download} disabled={exportQuiz.isPending} onClick={() => exportQuiz.mutate(quiz.id)}>
              {t('export-button')}
            </AdminButton>
          </div>
          {exportQuiz.isError && <ErrorNotice error={exportQuiz.error} />}
          {!!exportQuiz.data && <Notice tone="warning">{t('export-left-out', { count: exportQuiz.data })}</Notice>}
        </div>
      </Card>
      <Card title={t('danger')} className="quiz-settings__danger">
        <div className="quiz-settings__row">
          <div>
            <strong>{t('delete-title')}</strong>
            <p className="quiz-settings__muted">{t('delete-body', { games: gameCount })}</p>
          </div>
          <AdminButton variant="danger" icon={Trash2} onClick={() => setConfirmDelete(true)}>
            {t('delete')}
          </AdminButton>
        </div>
        {remove.isError && <ErrorNotice error={remove.error} />}
      </Card>
      <ConfirmDialog
        open={confirmLanguages}
        title={t('remove-languages-title')}
        confirmLabel={t('remove-languages-confirm')}
        destructive
        pending={save.isPending}
        onClose={() => setConfirmLanguages(false)}
        onConfirm={() => save.mutate({ languages }, { onSettled: () => setConfirmLanguages(false) })}>
        {t('remove-languages-body', { languages: removed.map(languageLabel).join(', ') })}
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmDelete}
        title={t('delete-confirm-title', { title: quiz.title })}
        confirmLabel={t('delete')}
        destructive
        pending={remove.isPending}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate()}>
        {t('delete-confirm-body', { games: gameCount })}
      </ConfirmDialog>
    </div>
  );
};

export default QuizSettings;
