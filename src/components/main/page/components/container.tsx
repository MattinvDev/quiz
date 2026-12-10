import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './container.scss';

type ContainerProps = {
  children: ReactNode;
  flex?: boolean;
  centered?: boolean;
};

const Container = ({ children, flex = false, centered = false }: ContainerProps) => {
  const { bemClassName, bemClassNames } = useBem('container');

  return (
    <section
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'flex', flex),
        bemClassName(null, 'centered', centered),
      )}>
      {children}
    </section>
  );
};

export default Container;
