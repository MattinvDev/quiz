import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type SegmentedProps<Value extends string> = {
  label: string;
  value: Value;
  options: { value: Value; label: string; icon?: LucideIcon }[];
  onChange: (value: Value) => void;
  disabled?: boolean;
};

/** A radio group that looks like a toggle bar. */
const Segmented = <Value extends string>({ label, value, options, onChange, disabled }: SegmentedProps<Value>) => {
  const { bemClassName, bemClassNames } = useBem('admin-segmented');
  const name = useId();

  return (
    <fieldset className={bemClassName()} disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      {options.map(({ value: option, label: optionLabel, icon: Icon }) => (
        <label
          key={option}
          className={bemClassNames(bemClassName('option'), bemClassName('option', 'active', option === value))}>
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={option}
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {Icon && <Icon aria-hidden="true" />}
          {optionLabel}
        </label>
      ))}
    </fieldset>
  );
};

export default Segmented;
