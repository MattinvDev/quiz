'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { commonLanguages, languageLabel } from '@/i18n/config';
import { languageCodeSchema, MAX_LANGUAGES } from '@/types/editor';

import AdminButton from '../ui/admin-button';

import './language-picker.scss';

type LanguagePickerProps = { value: string[]; onChange: (languages: string[]) => void; disabled?: boolean };

/** Chips for the quiz's content languages (the first is the default) plus a picker to add one. */
const LanguagePicker = ({ value, onChange, disabled }: LanguagePickerProps) => {
  const t = useTranslations('admin.languages');
  const selectId = useId();
  const [custom, setCustom] = useState('');
  const customValid = languageCodeSchema.safeParse(custom).success && !value.includes(custom.trim());
  const add = (code: string) => onChange([...value, code.trim()]);
  const full = value.length >= MAX_LANGUAGES;

  return (
    <div className="language-picker">
      <ul className="language-picker__chips">
        {value.map((code, index) => (
          <li key={code} className="language-picker__chip">
            {languageLabel(code)}
            {index === 0 && <span className="language-picker__default">{t('default')}</span>}
            {value.length > 1 && (
              <button
                type="button"
                disabled={disabled}
                aria-label={t('remove', { language: languageLabel(code) })}
                onClick={() => onChange(value.filter((language) => language !== code))}>
                <X aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!full && (
        <div className="language-picker__add">
          <label htmlFor={selectId} className="sr-only">
            {t('add')}
          </label>
          <select
            id={selectId}
            className="admin-control"
            value=""
            disabled={disabled}
            onChange={(event) => event.target.value && add(event.target.value)}>
            <option value="">{t('add')}</option>
            {commonLanguages
              .filter((code) => !value.includes(code))
              .map((code) => (
                <option key={code} value={code}>
                  {languageLabel(code)}
                </option>
              ))}
          </select>
          <input
            className="admin-control"
            placeholder={t('other-code')}
            aria-label={t('other-code')}
            value={custom}
            disabled={disabled}
            onChange={(event) => setCustom(event.target.value)}
          />
          <AdminButton
            disabled={!customValid || disabled}
            onClick={() => {
              add(custom);
              setCustom('');
            }}>
            {t('add-code')}
          </AdminButton>
        </div>
      )}
    </div>
  );
};

export default LanguagePicker;
