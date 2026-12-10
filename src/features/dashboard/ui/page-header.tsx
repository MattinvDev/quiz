import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Fragment, ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  crumbs?: { label: string; href: string }[];
  actions?: ReactNode;
};

const PageHeader = ({ title, description, crumbs, actions }: PageHeaderProps) => {
  const { bemClassName } = useBem('page-header');

  return (
    <header className={bemClassName()}>
      <div>
        {crumbs && (
          <nav aria-label="Breadcrumb" className={bemClassName('crumbs')}>
            {crumbs.map((crumb) => (
              <Fragment key={crumb.href}>
                <Link href={crumb.href}>{crumb.label}</Link>
                <ChevronRight size={14} aria-hidden="true" />
              </Fragment>
            ))}
          </nav>
        )}
        <h1 className={bemClassName('title')}>{title}</h1>
        {description && <p className={bemClassName('description')}>{description}</p>}
      </div>
      {actions && <div className={bemClassName('actions')}>{actions}</div>}
    </header>
  );
};

export default PageHeader;
