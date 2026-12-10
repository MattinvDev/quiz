import { useTranslations } from 'next-intl';
import React, { ReactNode, useEffect, useRef } from 'react';

type HostConfirmProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** A small modal question in the host's style ("End the game?"). */
const HostConfirm = ({
  open,
  title,
  children,
  confirmLabel,
  danger,
  pending,
  onConfirm,
  onClose,
}: HostConfirmProps) => {
  const t = useTranslations('quiz.host-panel');
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="host__confirm" aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      <p className="host__muted">{children}</p>
      <div className="host__confirm-actions">
        <button type="button" className="host__secondary" onClick={onClose} disabled={pending}>
          {t('cancel')}
        </button>
        <button type="button" className={danger ? 'host__danger' : 'host__go'} onClick={onConfirm} disabled={pending}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
};

export default HostConfirm;
