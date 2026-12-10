'use client';

import { useTranslations } from 'next-intl';

import { toApiError } from '@/lib/api/api-error';
import { useBem } from '@/shared/hooks/useBem';
import Button from '@components/button/Button';
import Variant from '@components/button/enums';

import { ErrorStateProps } from './types';

import './error-state.scss';

/** Translated message for a failed API request (per `ApiErrorCode`), with an optional retry button. */
const ErrorState = ({ error, onRetry, className, compact = false }: ErrorStateProps) => {
  const { bemClassName, bemClassNames } = useBem('error-state');
  const t = useTranslations('apiError');
  const { code, isRetryable } = toApiError(error);

  return (
    <div role="alert" className={bemClassNames(bemClassName(), bemClassName(null, 'compact', compact), className)}>
      <span className={bemClassName('badge')} aria-hidden="true">
        !
      </span>
      <div className={bemClassName('body')}>
        <h3 className={bemClassName('title')}>{t(`codes.${code}.title`)}</h3>
        <p className={bemClassName('message')}>{t(`codes.${code}.message`)}</p>
      </div>
      {onRetry && isRetryable && (
        <Button variant={Variant.GlassBorder} onClick={onRetry} customClasses={bemClassName('retry')}>
          <span>{t('retry')}</span>
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
