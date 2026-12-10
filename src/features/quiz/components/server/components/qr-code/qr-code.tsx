import { useTranslations } from 'next-intl';
import React from 'react';
import QRCode from 'react-qr-code';

import useQuizServerContext from '@/features/quiz/components/server/context/use-quiz-server-context';
import { useBem } from '@/shared/hooks/useBem';

import './qr-code.scss';

const QrCode = () => {
  const { bemClassName } = useBem('qr-code');
  const t = useTranslations('quiz');

  const { joinUrl, serverSession } = useQuizServerContext();

  if (!joinUrl) return null;

  return (
    <div className={bemClassName()}>
      <div className={bemClassName('card')}>
        <h2>{t('scan-to-join')}</h2>
        <QRCode
          value={joinUrl}
          size={256}
          style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
          viewBox={'0 0 256 256'}
          fgColor="var(--quiz-blue)"
          bgColor="transparent"
        />
        <p className={bemClassName('code')}>{serverSession?.joinCode}</p>
      </div>
    </div>
  );
};

export default QrCode;
