'use client';

import { AlertTriangle, CircleCheck, Info, OctagonAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ReactNode } from 'react';

import { toApiError } from '@/lib/api/api-error';
import { useBem } from '@/shared/hooks/useBem';

type Tone = 'info' | 'warning' | 'danger' | 'success';

const ICONS = { info: Info, warning: AlertTriangle, danger: OctagonAlert, success: CircleCheck };

type NoticeProps = { tone?: Tone; title?: ReactNode; children?: ReactNode; action?: ReactNode };

export const Notice = ({ tone = 'info', title, children, action }: NoticeProps) => {
  const { bemClassName, bemClassNames } = useBem('admin-notice');
  const Icon = ICONS[tone];

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={bemClassNames(bemClassName(), bemClassName(null, tone))}>
      <Icon aria-hidden="true" />
      <div className={bemClassName('body')}>
        {title && <div className={bemClassName('title')}>{title}</div>}
        {children}
      </div>
      {action}
    </div>
  );
};

/** A failed request: the translated title for its code, with the server's own explanation when it gave one. */
export const ErrorNotice = ({ error, action }: { error: unknown; action?: ReactNode }) => {
  const t = useTranslations('apiError');
  const apiError = toApiError(error);

  return (
    <Notice tone="danger" title={t(`codes.${apiError.code}.title`)} action={action}>
      {apiError.message || t(`codes.${apiError.code}.message`)}
    </Notice>
  );
};
