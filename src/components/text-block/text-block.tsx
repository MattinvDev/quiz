import { ReactNode } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import './text-block.scss';

export type TextBlockProps = {
  title?: string | ReactNode;
  subtitle?: string;
  description?: string;
  titleAs?: 'h1' | 'h2';
  children?: ReactNode;
  withPadding?: boolean;
  centered?: boolean;
  /** Aligns all text to the end (right), e.g. next to an image on the right. */
  alignEnd?: boolean;
};

const HeaderContent = ({
  title,
  subtitle = undefined,
  description = undefined,
  titleAs = 'h1',
  children = undefined,
  withPadding = false,
  centered = false,
  alignEnd = false,
}: TextBlockProps) => {
  const { bemClassName, bemClassNames } = useBem('text-block');

  const TitleTag = titleAs;

  return (
    <div
      className={bemClassNames(
        bemClassName(),
        bemClassName(null, 'with-padding', withPadding),
        bemClassName(null, 'centered', centered),
        bemClassName(null, 'align-end', alignEnd),
      )}>
      {subtitle && <h3>{subtitle}</h3>}
      {title && <TitleTag>{title}</TitleTag>}
      {description && <p>{description}</p>}
      {children && <div className={bemClassName('content')}>{children}</div>}
    </div>
  );
};
export default HeaderContent;
