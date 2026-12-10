import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { ButtonHTMLAttributes, ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type CommonProps = {
  variant?: Variant;
  size?: 'md' | 'sm';
  icon?: LucideIcon;
  /** Only the icon shows; `label` becomes the accessible name and tooltip. */
  iconOnly?: boolean;
  label?: string;
  children?: ReactNode;
};

type AdminButtonProps = CommonProps &
  (
    | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
    | { href: string; target?: string; onClick?: undefined; disabled?: undefined; type?: undefined }
  );

const AdminButton = ({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconOnly = false,
  label,
  children,
  ...rest
}: AdminButtonProps) => {
  const { bemClassName, bemClassNames } = useBem('admin-button');
  const className = bemClassNames(
    bemClassName(),
    bemClassName(null, variant),
    bemClassName(null, 'sm', size === 'sm'),
    bemClassName(null, 'icon', iconOnly),
  );
  const content = (
    <>
      {Icon && <Icon aria-hidden="true" />}
      {iconOnly ? null : (children ?? label)}
    </>
  );
  const a11y = iconOnly ? { 'aria-label': label, title: label } : {};

  if (rest.href !== undefined) {
    return (
      <Link href={rest.href} target={rest.target} className={className} {...a11y}>
        {content}
      </Link>
    );
  }

  const { type = 'button', ...button } = rest;

  return (
    // oxlint-disable-next-line react/button-has-type -- type is a prop with a 'button' default
    <button type={type} className={className} {...a11y} {...button}>
      {content}
    </button>
  );
};

export default AdminButton;
