'use client';

import { useTranslations } from 'next-intl';
import { ReactNode, useEffect, useRef } from 'react';

import { useBem } from '@/shared/hooks/useBem';

import AdminButton from './admin-button';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** Modal yes/no question on a native `<dialog>` (focus trap and Escape for free). */
const ConfirmDialog = ({
  open,
  title,
  children,
  confirmLabel,
  destructive = false,
  pending = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const { bemClassName } = useBem('admin-dialog');
  const t = useTranslations('admin.common');
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={bemClassName()} onClose={onClose}>
      <div className={bemClassName('form')}>
        <h2 className={bemClassName('title')}>{title}</h2>
        <div className={bemClassName('body')}>{children}</div>
        <div className={bemClassName('actions')}>
          <AdminButton onClick={onClose}>{t('cancel')}</AdminButton>
          <AdminButton variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} disabled={pending}>
            {confirmLabel}
          </AdminButton>
        </div>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
