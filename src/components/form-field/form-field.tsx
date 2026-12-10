import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, useId } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './form-field.scss';

type FieldProps = {
  label: string;
  hint?: string;
};

export const TextField = ({ label, hint, ...input }: FieldProps & InputHTMLAttributes<HTMLInputElement>) => {
  const { bemClassName } = useBem('form-field');
  const id = useId();

  return (
    <div className={bemClassName()}>
      <label htmlFor={id} className={bemClassName('label')}>
        {label}
      </label>
      <input id={id} className={bemClassName('control')} {...input} />
      {hint && <span className={bemClassName('hint')}>{hint}</span>}
    </div>
  );
};

export const SelectField = ({
  label,
  hint,
  children,
  ...select
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) => {
  const { bemClassName } = useBem('form-field');
  const id = useId();

  return (
    <div className={bemClassName()}>
      <label htmlFor={id} className={bemClassName('label')}>
        {label}
      </label>
      <select id={id} className={bemClassName('control')} {...select}>
        {children}
      </select>
      {hint && <span className={bemClassName('hint')}>{hint}</span>}
    </div>
  );
};
