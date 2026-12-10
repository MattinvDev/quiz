'use client';

import { useTranslations } from 'next-intl';

import { toApiError } from '@/lib/api/api-error';

/** A failed request in the player style: the translated title and message for its error code. */
const PlayerError = ({ error }: { error: unknown }) => {
  const t = useTranslations('apiError');
  const { code } = toApiError(error);

  return (
    <div role="alert" className="player__error">
      <strong>{t(`codes.${code}.title`)}</strong>
      {t(`codes.${code}.message`)}
    </div>
  );
};

export default PlayerError;
