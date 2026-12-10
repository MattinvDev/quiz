import { motion } from 'framer-motion';
import { useEffect, MouseEvent, PropsWithChildren } from 'react';

import { useBem } from '@/shared/hooks/useBem';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';
import Container from '@components/main/page/components/container';

import './detail-modal.scss';

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Close">
    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
  </svg>
);

export type DetailModalProps = {
  showNavigation?: boolean;
  onClose?: () => void;
  onHandleNext?: () => void;
  nextDisabled?: boolean;
  onHandlePrevious?: () => void;
  previousDisabled?: boolean;
  small?: boolean;
  dark?: boolean;
  className?: string;
};

const DetailModal = ({
  children,
  showNavigation,
  onClose,
  onHandleNext,
  nextDisabled,
  onHandlePrevious,
  previousDisabled,
  small = false,
  dark = false,
  className = undefined,
}: PropsWithChildren<DetailModalProps>) => {
  const { bemClassName, bemClassNames } = useBem('detail-modal');

  const handleBackgroundClick = () => {
    onClose?.();
  };

  const stopPropagation = (e: MouseEvent) => {
    e.stopPropagation();
  };

  // Freeze the page behind the modal so touch gestures can't scroll it while the modal is open
  useEffect(() => {
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;

    html.style.overflow = 'hidden';

    return () => {
      html.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') {
        onClose?.();
      }

      if (key === 'ArrowRight' && showNavigation && !nextDisabled) {
        onHandleNext?.();
      }

      if (key === 'ArrowLeft' && showNavigation && !previousDisabled) {
        onHandlePrevious?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onHandleNext, onHandlePrevious, showNavigation, nextDisabled, previousDisabled]);

  return (
    <motion.div
      className={bemClassNames(bemClassName(), bemClassName(null, 'dark', dark), className)}
      onClick={handleBackgroundClick}
      role="presentation">
      <Container>
        <motion.div
          className={bemClassNames(bemClassName('modal'), bemClassName('modal', 'small', small))}
          onClick={stopPropagation}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}>
          <div className={bemClassName('close-button')}>
            <Button variant={Variant.Plain} onClick={onClose}>
              <CloseIcon />
            </Button>
          </div>
          <div className={bemClassName('content')}>{children}</div>
          {showNavigation && (
            <div className={bemClassName('navigation')}>
              <Button variant={Variant.Plain} disabled={previousDisabled} onClick={onHandlePrevious}>
                <span aria-hidden="true">‹</span>
              </Button>
              <Button variant={Variant.Plain} disabled={nextDisabled} onClick={onHandleNext}>
                <span aria-hidden="true">›</span>
              </Button>
            </div>
          )}
        </motion.div>
      </Container>
    </motion.div>
  );
};

export default DetailModal;
