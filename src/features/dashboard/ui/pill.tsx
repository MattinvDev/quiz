import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

export type PillTone = 'neutral' | 'success' | 'accent' | 'warning' | 'danger';

const Pill = ({ tone = 'neutral', dot = false, children }: { tone?: PillTone; dot?: boolean; children: ReactNode }) => {
  const { bemClassName, bemClassNames } = useBem('admin-pill');

  return (
    <span
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, tone, tone !== 'neutral'),
        bemClassName(null, 'dot', dot),
      )}>
      {children}
    </span>
  );
};

export default Pill;
