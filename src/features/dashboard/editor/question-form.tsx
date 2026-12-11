'use client';

import { ArrowDown, ArrowUp, Check, Clapperboard, Copy, ListChecks, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { languageLabel } from '@/i18n/config';
import { useBem } from '@/shared/hooks/useBem';
import { ANSWER_COUNT, EditorQuestion, EditorTranslation, MediaSourceInput, questionIssues } from '@/types/editor';

import AdminButton from '../ui/admin-button';
import { InputField, TextareaField } from '../ui/field';
import Pill from '../ui/pill';
import Segmented from '../ui/segmented';
import ClipPicker from './clip-picker';
import ImagePicker from './image-picker';

type QuestionFormProps = {
  question: EditorQuestion;
  number: number;
  total: number;
  languages: string[];
  /** Blob folder for picture uploads; `null` when uploads are off. */
  imageFolder: string | null;
  locked: boolean;
  onChange: (recipe: (question: EditorQuestion) => EditorQuestion) => void;
  onMove: (delta: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

const LETTERS = ['A', 'B', 'C', 'D'];

const emptyTranslation = (): EditorTranslation => ({
  text: '',
  answers: Array.from({ length: ANSWER_COUNT }, () => ''),
});

const QuestionForm = ({
  question,
  number,
  total,
  languages,
  imageFolder,
  locked,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
}: QuestionFormProps) => {
  const { bemClassName, bemClassNames } = useBem('question-form');
  const t = useTranslations('admin.editor');
  const [language, setLanguage] = useState(languages[0]);
  const activeLanguage = languages.includes(language) ? language : languages[0];
  const translation = question.translations[activeLanguage] ?? emptyTranslation();
  const issues = questionIssues(question, languages);
  const languageHasIssue = (code: string) => issues.some((issue) => 'language' in issue && issue.language === code);

  const setTranslation = (patch: Partial<EditorTranslation>) =>
    onChange((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [activeLanguage]: { ...(current.translations[activeLanguage] ?? emptyTranslation()), ...patch },
      },
    }));

  const setClip = (clip: 'start' | 'end', source: MediaSourceInput | undefined) =>
    onChange((current) => {
      const media = { ...current.media, [clip]: source };

      if (!source) delete media[clip];

      return { ...current, media: media.start || media.end ? media : null };
    });

  return (
    <div className={bemClassName()}>
      <div className={bemClassName('toolbar')}>
        <div className={bemClassName('heading')}>
          <h2>{t('question-number', { number })}</h2>
          {issues.length > 0 ? (
            <Pill tone="warning">{t('incomplete')}</Pill>
          ) : (
            <Pill tone="success">{t('complete')}</Pill>
          )}
        </div>
        <div className={bemClassName('actions')}>
          <AdminButton
            size="sm"
            variant="ghost"
            icon={ArrowUp}
            iconOnly
            label={t('move-up')}
            onClick={() => onMove(-1)}
            disabled={locked || number === 1}
          />
          <AdminButton
            size="sm"
            variant="ghost"
            icon={ArrowDown}
            iconOnly
            label={t('move-down')}
            onClick={() => onMove(1)}
            disabled={locked || number === total}
          />
          <AdminButton
            size="sm"
            variant="ghost"
            icon={Copy}
            iconOnly
            label={t('duplicate')}
            onClick={onDuplicate}
            disabled={locked}
          />
          <AdminButton
            size="sm"
            variant="ghost"
            icon={Trash2}
            iconOnly
            label={t('delete')}
            onClick={onDelete}
            disabled={locked}
          />
        </div>
      </div>

      <div className={bemClassName('settings')}>
        <div className="admin-field">
          <span className="admin-field__label">{t('type')}</span>
          <Segmented
            label={t('type')}
            value={question.type}
            onChange={(type) => onChange((current) => ({ ...current, type }))}
            options={[
              { value: 'abcd', label: t('type-abcd'), icon: ListChecks },
              { value: 'video', label: t('type-video'), icon: Clapperboard },
            ]}
          />
        </div>
        <InputField
          label={t('duration')}
          type="number"
          min={5}
          max={600}
          className={bemClassName('duration')}
          value={question.durationSeconds}
          hint={t('duration-hint')}
          onChange={(event) => {
            const seconds = Math.round(Number(event.target.value));

            if (seconds >= 5 && seconds <= 600) onChange((current) => ({ ...current, durationSeconds: seconds }));
          }}
        />
      </div>

      {languages.length > 1 && (
        <div role="tablist" aria-label={t('language')} className={bemClassName('languages')}>
          {languages.map((code) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={code === activeLanguage}
              className={bemClassNames(
                bemClassName('language'),
                bemClassName('language', 'active', code === activeLanguage),
              )}
              onClick={() => setLanguage(code)}>
              {languageLabel(code)}
              {languageHasIssue(code) && <span className={bemClassName('language-dot')} aria-label={t('incomplete')} />}
            </button>
          ))}
        </div>
      )}

      <TextareaField
        key={`text-${activeLanguage}`}
        label={t('question-text')}
        placeholder={t('question-placeholder')}
        value={translation.text}
        maxLength={1000}
        rows={3}
        onChange={(event) => setTranslation({ text: event.target.value })}
      />

      {question.type === 'abcd' && (
        <ImagePicker
          key={`image-${question.id}`}
          questionId={question.id}
          value={question.image}
          imageFolder={imageFolder}
          onChange={(image) => onChange((current) => ({ ...current, image }))}
        />
      )}

      <fieldset className={bemClassName('answers')}>
        <legend className="admin-field__label">{t('answers')}</legend>
        <p className="admin-field__hint">{t('answers-hint')}</p>
        {LETTERS.map((letter, index) => {
          const correct = question.correctAnswerIndex === index;

          return (
            <div
              key={letter}
              className={bemClassNames(bemClassName('answer'), bemClassName('answer', 'correct', correct))}>
              <label className={bemClassName('letter')} title={t('mark-correct')}>
                <input
                  type="radio"
                  name={`correct-${question.id}`}
                  className="sr-only"
                  checked={correct}
                  onChange={() => onChange((current) => ({ ...current, correctAnswerIndex: index }))}
                />
                {correct ? <Check aria-hidden="true" /> : letter}
                <span className="sr-only">{t('mark-correct-letter', { letter })}</span>
              </label>
              <input
                className="admin-control"
                aria-label={t('answer-letter', { letter })}
                placeholder={t('answer-placeholder', { letter })}
                value={translation.answers[index] ?? ''}
                maxLength={300}
                onChange={(event) =>
                  setTranslation({
                    answers: translation.answers.map((answer, i) => (i === index ? event.target.value : answer)),
                  })
                }
              />
            </div>
          );
        })}
      </fieldset>

      {question.type === 'video' && (
        <div className={bemClassName('clips')}>
          <ClipPicker
            key={`start-${question.id}`}
            label={t('start-clip')}
            description={t('start-clip-hint')}
            value={question.media?.start}
            onChange={(source) => setClip('start', source)}
          />
          <ClipPicker
            key={`end-${question.id}`}
            label={t('end-clip')}
            description={t('end-clip-hint')}
            value={question.media?.end}
            onChange={(source) => setClip('end', source)}
          />
        </div>
      )}
    </div>
  );
};

export default QuestionForm;
