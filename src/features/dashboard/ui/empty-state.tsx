import type { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type EmptyStateProps = { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode };

const EmptyState = ({ icon: Icon, title, children, action }: EmptyStateProps) => {
  const { bemClassName } = useBem('admin-empty');

  return (
    <div className={bemClassName()}>
      <span className={bemClassName('icon')}>
        <Icon aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className={bemClassName('action')}>{action}</div>}
    </div>
  );
};

export default EmptyState;
