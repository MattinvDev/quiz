import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './page.scss';

type PageProps = {
  children: ReactNode;
  variant?: string;
};

/** Full-height page wrapper; `variant` adds a `page--<variant>` modifier. */
const Page = ({ children, variant }: PageProps) => {
  const { bemClassName, bemClassNames } = useBem('page');

  return (
    <div className={bemClassNames(bemClassName(), bemClassName(null, variant, !!variant))} id="page">
      {children}
    </div>
  );
};

export default Page;
