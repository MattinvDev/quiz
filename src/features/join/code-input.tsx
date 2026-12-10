'use client';

import { useId, useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './code-input.scss';

export const CODE_LENGTH = 6;

/** Join codes are capitals and digits; anything else typed or pasted is dropped. */
export const normalizeCode = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);

type CodeInputProps = { label: string; value: string; onChange: (code: string) => void };

/**
 * One box per character, backed by a single real input stretched over the boxes. Typing, pasting a whole code,
 * backspace, the phone keyboard and screen readers all work like a normal text field.
 */
const CodeInput = ({ label, value, onChange }: CodeInputProps) => {
  const { bemClassName, bemClassNames } = useBem('code-input');
  const id = useId();
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <div className={bemClassName()}>
      <label htmlFor={id} className={bemClassName('label')}>
        {label}
      </label>
      <div className={bemClassName('field')}>
        <input
          id={id}
          className={bemClassName('control')}
          value={value}
          onChange={(event) => onChange(normalizeCode(event.target.value))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          // No maxLength: it would cut a pasted "K7Q-M2X" before normalizeCode drops the dash.
          required
        />
        <div className={bemClassName('boxes')} aria-hidden="true">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <span
              key={index}
              className={bemClassNames(
                bemClassName('box'),
                bemClassName('box', 'filled', index < value.length),
                bemClassName('box', 'active', focused && index === activeIndex),
              )}>
              {value[index] ?? ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CodeInput;
