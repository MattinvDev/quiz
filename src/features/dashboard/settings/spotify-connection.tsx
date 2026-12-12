'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Disc3, LogIn, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { apiRequest } from '@/lib/api/client';
import { spotifyStatusSchema } from '@/types/integrations';

import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import { ErrorNotice, Notice } from '../ui/notice';
import Pill from '../ui/pill';

const ENDPOINT = '/api/integrations/spotify';

/** What `?spotify=` on the settings page means after the connect flow. */
export type SpotifyOutcome = 'connected' | 'denied' | 'expired' | 'error' | 'unavailable';

/**
 * Connects the account to Spotify, so the big screen can play Spotify songs with it. Connecting goes through Spotify's
 * own sign-in (`/api/integrations/spotify/connect`); only a refresh token is stored, encrypted.
 */
const SpotifyConnection = ({ outcome }: { outcome?: SpotifyOutcome }) => {
  const t = useTranslations('settings.spotify');
  const tAdmin = useTranslations('admin.video-sources');
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ['spotify'], queryFn: () => apiRequest(ENDPOINT, spotifyStatusSchema) });
  const remove = useMutation({
    mutationFn: () => apiRequest(ENDPOINT, spotifyStatusSchema, { method: 'DELETE' }),
    onSuccess: (data) => queryClient.setQueryData(['spotify'], data),
  });
  const connected = status.data?.connected ? status.data : undefined;

  return (
    <Card
      title={
        <span className="video-sources__title">
          <Disc3 aria-hidden="true" /> Spotify
        </span>
      }
      actions={
        connected ? (
          <Pill tone="success" dot>
            {tAdmin('connected')}
          </Pill>
        ) : (
          <Pill>{tAdmin('not-connected')}</Pill>
        )
      }>
      <div className="admin-stack">
        <p className="video-sources__muted">{t('intro')}</p>
        {status.isError && <ErrorNotice error={status.error} />}
        {outcome && outcome !== 'connected' && <Notice tone="warning">{t(`outcome-${outcome}`)}</Notice>}
        {status.data && !status.data.enabled && <Notice tone="info">{t('unavailable')}</Notice>}
        {connected && (
          <Notice tone={connected.premium ? 'success' : 'warning'}>
            {t('connected-as', { name: connected.displayName })} {!connected.premium && t('not-premium')}
          </Notice>
        )}
        {status.data?.enabled && (
          <div className="video-sources__actions">
            {/* A plain link: the connect route redirects to Spotify's sign-in page. */}
            <a className="admin-button admin-button--primary" href={`${ENDPOINT}/connect`}>
              <LogIn aria-hidden="true" />
              {connected ? t('reconnect') : t('connect')}
            </a>
            {connected && (
              <AdminButton variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
                {t('disconnect')}
              </AdminButton>
            )}
          </div>
        )}
        {remove.isError && <ErrorNotice error={remove.error} />}
        <p className="video-sources__security">
          <ShieldCheck aria-hidden="true" />
          {t('security')}
        </p>
      </div>
    </Card>
  );
};

export default SpotifyConnection;
