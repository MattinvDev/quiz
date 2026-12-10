import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type CardProps = {
  title?: ReactNode;
  actions?: ReactNode;
  /** No padding around the body, for tables and lists that run to the edge. */
  flush?: boolean;
  className?: string;
  children: ReactNode;
};

const Card = ({ title, actions, flush = false, className, children }: CardProps) => {
  const { bemClassName, bemClassNames } = useBem('admin-card');

  return (
    <section className={bemClassNames(bemClassName(), className)}>
      {(title || actions) && (
        <div className={bemClassName('header')}>
          {title && <h2>{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bemClassNames(bemClassName('body'), bemClassName('body', 'flush', flush))}>{children}</div>
    </section>
  );
};

export default Card;
