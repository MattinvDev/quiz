import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useId } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Renders the label for screen readers only. */
  hideLabel?: boolean;
  className?: string;
};

const FieldShell = ({
  id,
  label,
  hint,
  error,
  hideLabel,
  className,
  children,
}: FieldProps & { id: string; children: ReactNode }) => {
  const { bemClassName, bemClassNames } = useBem('admin-field');

  return (
    <div className={bemClassNames(bemClassName(), className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : bemClassName('label')}>
        {label}
      </label>
      {children}
      {error ? (
        <span className={bemClassName('error')}>{error}</span>
      ) : (
        hint && <span className={bemClassName('hint')}>{hint}</span>
      )}
    </div>
  );
};

export const InputField = ({
  label,
  hint,
  error,
  hideLabel,
  className,
  ...input
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) => {
  const id = useId();

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
      <input id={id} className="admin-control" aria-invalid={!!error} {...input} />
    </FieldShell>
  );
};

export const TextareaField = ({
  label,
  hint,
  error,
  hideLabel,
  className,
  ...textarea
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  const id = useId();

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
      <textarea id={id} className="admin-control admin-control--textarea" aria-invalid={!!error} {...textarea} />
    </FieldShell>
  );
};

export const SelectField = ({
  label,
  hint,
  error,
  hideLabel,
  className,
  children,
  ...select
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) => {
  const id = useId();

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
      <select id={id} className="admin-control" {...select}>
        {children}
      </select>
    </FieldShell>
  );
};
