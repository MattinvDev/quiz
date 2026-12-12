'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Film, KeyRound, Link2, ShieldCheck, TvMinimalPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import { jellyfinStatusSchema } from '@/types/integrations';

import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import { InputField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';
import PageHeader from '../ui/page-header';
import Pill from '../ui/pill';
import SpotifyConnection, { type SpotifyOutcome } from './spotify-connection';

import './video-sources.scss';

const ENDPOINT = '/api/integrations/jellyfin';

/**
 * The account's video and music sources: Jellyfin (clips and songs), YouTube and links, and Spotify (songs on the big
 * screen, see `SpotifyConnection`). Connects the account to a Jellyfin server, so video questions can play clips from it. The key is checked against
 * Jellyfin, stored encrypted and never shown again (only its last 4 characters).
 */
const VideoSources = ({ spotifyOutcome }: { spotifyOutcome?: SpotifyOutcome }) => {
  const t = useTranslations('settings');
  const tAdmin = useTranslations('admin.video-sources');
  const queryClient = useQueryClient();
  const [serverUrl, setServerUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const status = useQuery({ queryKey: ['jellyfin'], queryFn: () => apiRequest(ENDPOINT, jellyfinStatusSchema) });
  const onSuccess = (data: unknown) => {
    queryClient.setQueryData(['jellyfin'], data);
    void queryClient.invalidateQueries({ queryKey: ['jellyfin-search'] });
    setApiKey('');
  };
  const save = useMutation({
    mutationFn: () => apiRequest(ENDPOINT, jellyfinStatusSchema, { method: 'PUT', body: { serverUrl, apiKey } }),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: () => apiRequest(ENDPOINT, jellyfinStatusSchema, { method: 'DELETE' }),
    onSuccess,
  });
  const connected = status.data?.connected ? status.data : undefined;

  return (
    <>
      <PageHeader title={t('title')} description={tAdmin('description')} />
      <div className="admin-stack video-sources">
        <Card
          title={
            <span className="video-sources__title">
              <Film aria-hidden="true" /> Jellyfin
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
            <p className="video-sources__muted">{t('jellyfin-intro')}</p>
            {status.isError && <ErrorNotice error={status.error} />}
            {connected && (
              <Notice tone="success">
                {t('jellyfin-connected', {
                  server: connected.serverName ?? connected.serverUrl,
                  hint: connected.keyHint,
                })}
              </Notice>
            )}
            <form
              className="video-sources__form"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}>
              <InputField
                label={t('server-url')}
                type="url"
                placeholder={connected?.serverUrl ?? 'https://jellyfin.example.com'}
                value={serverUrl}
                onChange={(event) => setServerUrl(event.target.value)}
                required
              />
              <InputField
                label={t('api-key')}
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                hint={t('api-key-hint')}
                required
              />
              {save.isError && <ErrorNotice error={save.error} />}
              <div className="video-sources__actions">
                <AdminButton type="submit" variant="primary" icon={KeyRound} disabled={save.isPending}>
                  {connected ? t('replace') : t('connect')}
                </AdminButton>
                {connected && (
                  <AdminButton variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
                    {t('disconnect')}
                  </AdminButton>
                )}
              </div>
            </form>
            <p className="video-sources__security">
              <ShieldCheck aria-hidden="true" />
              {tAdmin('security')}
            </p>
          </div>
        </Card>
        <div className="video-sources__grid">
          <Card
            title={
              <span className="video-sources__title">
                <TvMinimalPlay aria-hidden="true" /> YouTube
              </span>
            }
            actions={<Pill tone="accent">{tAdmin('no-setup')}</Pill>}>
            <p className="video-sources__muted">{t('youtube-intro')}</p>
          </Card>
          <Card
            title={
              <span className="video-sources__title">
                <Link2 aria-hidden="true" /> {tAdmin('url-title')}
              </span>
            }
            actions={<Pill tone="accent">{tAdmin('no-setup')}</Pill>}>
            <p className="video-sources__muted">{tAdmin('url-body')}</p>
          </Card>
        </div>
        <SpotifyConnection outcome={spotifyOutcome} />
      </div>
    </>
  );
};

export default VideoSources;
