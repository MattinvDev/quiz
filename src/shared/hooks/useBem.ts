import { useCallback } from 'react';

type BemClassName = (element?: string | null, modifier?: string | null, condition?: boolean) => string | undefined;

type BemClassNames = (...classNames: (string | undefined | false | (string | undefined | false)[])[]) => string;

export const useBem = (
  block: string,
): {
  bemClassName: BemClassName;
  bemClassNames: BemClassNames;
} => {
  const bemClassName: BemClassName = useCallback(
    (element, modifier, condition = true) => {
      if (!condition) return undefined;
      let base = block;
      if (element) base += `__${element}`;
      if (modifier) base += `--${modifier}`;
      return base;
    },
    [block],
  );
  const bemClassNames: BemClassNames = useCallback((...args) => {
    const classList = args.flat().filter(Boolean);
    return classList.join(' ');
  }, []);
  return { bemClassName, bemClassNames };
};
