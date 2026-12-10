'use client';

import { useQuery } from '@tanstack/react-query';
import { Clapperboard, ExternalLink, Film, Link2, Search, Trash2, TvMinimalPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import { useBem } from '@/shared/hooks/useBem';
import { jellyfinItemsSchema, JellyfinItem, mediaSourceSchema, MediaSourceInput } from '@/types/editor';
import { jellyfinStatusSchema } from '@/types/integrations';

import AdminButton from '../ui/admin-button';
import { InputField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';
import Segmented from '../ui/segmented';

import './clip-picker.scss';

type Provider = MediaSourceInput['provider'];

type ClipPickerProps = {
  label: string;
  description: string;
  value: MediaSourceInput | undefined;
  onChange: (value: MediaSourceInput | undefined) => void;
};

const SEARCH_DELAY_MS = 300;

/** `90`, `1:30` or `1:02:03` to seconds; undefined for empty or unreadable input. */
export const parseTime = (input: string) => {
  const parts = input.trim().split(':');

  if (!input.trim() || parts.some((part) => !/^\d+$/.test(part)) || parts.length > 3) return undefined;

  return parts.reduce((total, part) => total * 60 + Number(part), 0);
};

export const formatTime = (seconds: number | undefined | null) => {
  if (seconds === undefined || seconds === null) return '';

  const minutes = Math.floor(seconds / 60);

  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};

/** Reads a video id (and a `t=` start time) from a YouTube link, or takes a bare 11-character id. */
export const parseYouTube = (input: string): { videoId: string; startSeconds?: number } | undefined => {
  const value = input.trim();

  if (/^[\w-]{11}$/.test(value)) return { videoId: value };

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let videoId: string | undefined;

  if (host === 'youtu.be') videoId = url.pathname.slice(1);
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    videoId = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1];
  }

  if (!videoId || !/^[\w-]{11}$/.test(videoId)) return undefined;

  const t = url.searchParams.get('t') ?? url.searchParams.get('start');
  const startSeconds = t ? Number(t.replace(/s$/, '')) : undefined;

  return { videoId, ...(startSeconds && Number.isInteger(startSeconds) ? { startSeconds } : {}) };
};

const useDebounced = <T,>(value: T, delay: number) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

const jellyfinImage = (itemId: string) => `/api/integrations/jellyfin/items/${itemId}/image`;

const JellyfinPoster = ({ item, className }: { item: Pick<JellyfinItem, 'id' | 'hasImage'>; className?: string }) =>
  item.hasImage ? (
    // oxlint-disable-next-line nextjs/no-img-element -- streamed through our own authenticated proxy, not optimisable
    <img src={jellyfinImage(item.id)} alt="" loading="lazy" className={className} />
  ) : (
    <span className={className}>
      <Film aria-hidden="true" />
    </span>
  );

const itemMeta = (item: JellyfinItem) =>
  [item.detail, item.durationSeconds ? formatTime(item.durationSeconds) : null].filter(Boolean).join(' · ');

const JellyfinClip = ({ value, onChange }: Pick<ClipPickerProps, 'onChange'> & { value: string | undefined }) => {
  const { bemClassName } = useBem('clip-picker');
  const t = useTranslations('admin.clips');
  const [search, setSearch] = useState('');
  const [browsing, setBrowsing] = useState(!value);
  const term = useDebounced(search.trim(), SEARCH_DELAY_MS);
  const status = useQuery({
    queryKey: ['jellyfin'],
    queryFn: () => apiRequest('/api/integrations/jellyfin', jellyfinStatusSchema),
  });
  const connected = !!status.data?.connected;
  const selected = useQuery({
    queryKey: ['jellyfin-item', value],
    queryFn: () => apiRequest('/api/integrations/jellyfin/items', jellyfinItemsSchema, { query: { ids: value ?? '' } }),
    enabled: connected && !!value,
    staleTime: Infinity,
    select: ({ items }) => items[0],
  });
  const results = useQuery({
    queryKey: ['jellyfin-search', term],
    queryFn: () =>
      apiRequest('/api/integrations/jellyfin/items', jellyfinItemsSchema, term ? { query: { search: term } } : {}),
    enabled: connected && browsing,
    staleTime: 60_000,
  });

  if (status.isPending) return <p className={bemClassName('muted')}>{t('loading')}</p>;

  if (!connected) {
    return (
      <Notice tone="info" title={t('jellyfin-not-connected')}>
        {t('jellyfin-not-connected-body')} <Link href="/dashboard/settings">{t('to-settings')}</Link>
      </Notice>
    );
  }

  return (
    <div className={bemClassName('jellyfin')}>
      {value && (
        <div className={bemClassName('selected')}>
          <JellyfinPoster item={{ id: value, hasImage: true }} className={bemClassName('selected-poster')} />
          <div className={bemClassName('selected-text')}>
            <strong>{selected.data?.name ?? (selected.isPending ? t('loading') : t('jellyfin-unknown'))}</strong>
            <span>{selected.data ? itemMeta(selected.data) : value}</span>
          </div>
          <AdminButton size="sm" onClick={() => setBrowsing((open) => !open)}>
            {browsing ? t('close') : t('change')}
          </AdminButton>
        </div>
      )}
      {browsing && (
        <>
          <div className={bemClassName('search')}>
            <Search aria-hidden="true" />
            <input
              className="admin-control"
              type="search"
              placeholder={t('jellyfin-search')}
              aria-label={t('jellyfin-search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {results.isError && <ErrorNotice error={results.error} />}
          {!term && <p className={bemClassName('muted')}>{t('jellyfin-recent')}</p>}
          <ul className={bemClassName('results')}>
            {results.data?.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={bemClassName('result')}
                  aria-pressed={item.id === value}
                  onClick={() => {
                    onChange({ provider: 'jellyfin', itemId: item.id });
                    setBrowsing(false);
                  }}>
                  <JellyfinPoster item={item} className={bemClassName('result-poster')} />
                  <strong>{item.name}</strong>
                  <span>{itemMeta(item)}</span>
                </button>
              </li>
            ))}
          </ul>
          {results.data?.items.length === 0 && <p className={bemClassName('muted')}>{t('jellyfin-none')}</p>}
        </>
      )}
    </div>
  );
};

type YouTubeValue = Extract<MediaSourceInput, { provider: 'youtube' }>;

const YouTubeClip = ({ value, onChange }: Pick<ClipPickerProps, 'onChange'> & { value: YouTubeValue | undefined }) => {
  const { bemClassName } = useBem('clip-picker');
  const t = useTranslations('admin.clips');
  const [link, setLink] = useState(value ? `https://youtu.be/${value.videoId}` : '');
  const [start, setStart] = useState(formatTime(value?.startSeconds));
  const [end, setEnd] = useState(formatTime(value?.endSeconds));
  const parsed = parseYouTube(link);
  const startSeconds = parseTime(start);
  const endSeconds = parseTime(end);
  const timeError =
    (start && startSeconds === undefined) || (end && endSeconds === undefined)
      ? t('time-invalid')
      : startSeconds !== undefined && endSeconds !== undefined && endSeconds <= startSeconds
        ? t('time-order')
        : undefined;

  const commit = (next: { link?: string; start?: string; end?: string }) => {
    const video = parseYouTube(next.link ?? link);
    const nextStart = parseTime(next.start ?? start) ?? (next.link ? video?.startSeconds : undefined);
    const nextEnd = parseTime(next.end ?? end);

    if (!(next.link ?? link).trim()) return onChange(undefined);
    if (!video) return;
    if (nextStart !== undefined && nextEnd !== undefined && nextEnd <= nextStart) return;

    onChange({
      provider: 'youtube',
      videoId: video.videoId,
      ...(nextStart !== undefined ? { startSeconds: nextStart } : {}),
      ...(nextEnd !== undefined ? { endSeconds: nextEnd } : {}),
    });
  };

  return (
    <div className={bemClassName('youtube')}>
      <InputField
        label={t('youtube-link')}
        placeholder="https://www.youtube.com/watch?v=…"
        value={link}
        error={link.trim() && !parsed ? t('youtube-invalid') : undefined}
        onChange={(event) => {
          const nextLink = event.target.value;
          const video = parseYouTube(nextLink);

          setLink(nextLink);

          if (video?.startSeconds !== undefined && !start) setStart(formatTime(video.startSeconds));

          commit({ link: nextLink });
        }}
      />
      <div className={bemClassName('times')}>
        <InputField
          label={t('start-time')}
          placeholder="0:00"
          inputMode="numeric"
          value={start}
          onChange={(event) => {
            setStart(event.target.value);
            commit({ start: event.target.value });
          }}
        />
        <InputField
          label={t('end-time')}
          placeholder={t('end-time-placeholder')}
          inputMode="numeric"
          value={end}
          onChange={(event) => {
            setEnd(event.target.value);
            commit({ end: event.target.value });
          }}
        />
      </div>
      {timeError && <span className="admin-field__error">{timeError}</span>}
      {parsed && (
        <a
          className={bemClassName('youtube-preview')}
          href={`https://www.youtube.com/watch?v=${parsed.videoId}${startSeconds ? `&t=${startSeconds}` : ''}`}
          target="_blank"
          rel="noreferrer">
          {/* oxlint-disable-next-line nextjs/no-img-element -- external thumbnail, no need for image optimisation */}
          <img src={`https://i.ytimg.com/vi/${parsed.videoId}/mqdefault.jpg`} alt="" />
          <span>
            {t('youtube-open')} <ExternalLink aria-hidden="true" />
          </span>
        </a>
      )}
    </div>
  );
};

const UrlClip = ({ value, onChange }: Pick<ClipPickerProps, 'onChange'> & { value: string | undefined }) => {
  const t = useTranslations('admin.clips');
  const [url, setUrl] = useState(value ?? '');
  const valid = mediaSourceSchema.safeParse({ provider: 'url', url: url.trim() }).success;

  return (
    <InputField
      label={t('url')}
      type="url"
      placeholder="https://example.com/clip.mp4"
      hint={t('url-hint')}
      value={url}
      error={url.trim() && !valid ? t('url-invalid') : undefined}
      onChange={(event) => {
        const next = event.target.value;

        setUrl(next);

        if (!next.trim()) onChange(undefined);
        else if (mediaSourceSchema.safeParse({ provider: 'url', url: next.trim() }).success)
          onChange({ provider: 'url', url: next.trim() });
      }}
    />
  );
};

/** One clip of a video question: pick the provider, then a Jellyfin video, a YouTube link or a file URL. */
const ClipPicker = ({ label, description, value, onChange }: ClipPickerProps) => {
  const { bemClassName } = useBem('clip-picker');
  const t = useTranslations('admin.clips');
  const [provider, setProvider] = useState<Provider>(value?.provider ?? 'jellyfin');

  return (
    <section className={bemClassName()}>
      <header className={bemClassName('header')}>
        <span className={bemClassName('icon')}>
          <Clapperboard aria-hidden="true" />
        </span>
        <div>
          <h3>{label}</h3>
          <p>{description}</p>
        </div>
        {value && (
          <AdminButton
            size="sm"
            variant="ghost"
            icon={Trash2}
            iconOnly
            label={t('remove')}
            onClick={() => onChange(undefined)}
          />
        )}
      </header>
      <Segmented
        label={t('source')}
        value={provider}
        onChange={(next) => {
          setProvider(next);

          if (value && value.provider !== next) onChange(undefined);
        }}
        options={[
          { value: 'jellyfin', label: 'Jellyfin', icon: Film },
          { value: 'youtube', label: 'YouTube', icon: TvMinimalPlay },
          { value: 'url', label: t('provider-url'), icon: Link2 },
        ]}
      />
      {provider === 'jellyfin' && (
        <JellyfinClip value={value?.provider === 'jellyfin' ? value.itemId : undefined} onChange={onChange} />
      )}
      {provider === 'youtube' && (
        <YouTubeClip value={value?.provider === 'youtube' ? value : undefined} onChange={onChange} />
      )}
      {provider === 'url' && <UrlClip value={value?.provider === 'url' ? value.url : undefined} onChange={onChange} />}
    </section>
  );
};

export default ClipPicker;
