'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Disc3, Film, Link2, Music, Plus, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ReactNode, useEffect, useRef, useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import { useBem } from '@/shared/hooks/useBem';
import { jellyfinItemsSchema, JellyfinItem } from '@/types/editor';
import { jellyfinStatusSchema, spotifyStatusSchema, spotifyTracksSchema, SpotifyTrack } from '@/types/integrations';
import { Song, SongLibrary, createSongPayloadSchema } from '@/types/music';

import { formatTime, parseTime } from '../editor/clip-picker';
import AdminButton from '../ui/admin-button';
import { InputField } from '../ui/field';
import { ErrorNotice, Notice } from '../ui/notice';
import Segmented from '../ui/segmented';
import { createSong, songsQueryKey, updateSong } from './music-api';

/** A native `<dialog>` that opens and closes with `open` (focus trap and Escape for free). */
export const Dialog = ({
  open,
  onClose,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={`admin-dialog${wide ? ' admin-dialog--wide' : ''}`} onClose={onClose}>
      {open && children}
    </dialog>
  );
};

/** Puts a new or changed song into the cached library, so the table updates without a refetch. */
export const useUpsertSongInCache = () => {
  const queryClient = useQueryClient();

  return (song: Song) =>
    queryClient.setQueryData<SongLibrary>(songsQueryKey, (library) => {
      if (!library) return library;

      const exists = library.songs.some(({ id }) => id === song.id);

      return {
        ...library,
        usedBytes: library.usedBytes + (exists ? 0 : (song.sizeBytes ?? 0)),
        songs: exists ? library.songs.map((item) => (item.id === song.id ? song : item)) : [song, ...library.songs],
      };
    });
};

/** Title, artist and where the song starts playing. */
export const EditSongDialog = ({ song, onClose }: { song: Song | null; onClose: () => void }) => (
  <Dialog open={!!song} onClose={onClose}>
    {song && <EditSongForm song={song} onClose={onClose} />}
  </Dialog>
);

const EditSongForm = ({ song, onClose }: { song: Song; onClose: () => void }) => {
  const t = useTranslations('admin.music');
  const tCommon = useTranslations('admin.common');
  const upsert = useUpsertSongInCache();
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist ?? '');
  const [start, setStart] = useState(song.startSeconds ? formatTime(song.startSeconds) : '');
  const startSeconds = start.trim() ? parseTime(start) : 0;
  const startError =
    startSeconds === undefined
      ? t('start-invalid')
      : song.durationSeconds && startSeconds >= song.durationSeconds
        ? t('start-too-late')
        : undefined;
  const save = useMutation({
    mutationFn: () => updateSong(song.id, { title: title.trim(), artist: artist.trim() || null, startSeconds }),
    onSuccess: (saved) => {
      upsert(saved);
      onClose();
    },
  });

  return (
    <form
      className="admin-dialog__form"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}>
      <h2 className="admin-dialog__title">{t('edit-title')}</h2>
      <InputField
        label={t('song-title')}
        value={title}
        maxLength={200}
        required
        onChange={(event) => setTitle(event.target.value)}
      />
      <InputField
        label={t('artist')}
        value={artist}
        maxLength={200}
        onChange={(event) => setArtist(event.target.value)}
      />
      <InputField
        label={t('start-at')}
        placeholder="0:00"
        inputMode="numeric"
        hint={t('start-at-hint')}
        value={start}
        error={startError}
        onChange={(event) => setStart(event.target.value)}
      />
      {save.isError && <ErrorNotice error={save.error} />}
      <div className="admin-dialog__actions">
        <AdminButton onClick={onClose}>{tCommon('cancel')}</AdminButton>
        <AdminButton type="submit" variant="primary" disabled={save.isPending || !title.trim() || !!startError}>
          {t('save')}
        </AdminButton>
      </div>
    </form>
  );
};

const SEARCH_DELAY_MS = 300;

const useDebounced = (value: string) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [value]);

  return debounced;
};

/** Album art, or a note icon when there is none or it fails to load. */
export const CoverImage = ({ src, className }: { src: string | null; className?: string }) => {
  const [failed, setFailed] = useState(false);

  return failed || !src ? (
    <span className={className}>
      <Music aria-hidden="true" />
    </span>
  ) : (
    // oxlint-disable-next-line nextjs/no-img-element -- our authenticated proxy or Spotify's CDN, not optimisable
    <img src={src} alt="" loading="lazy" className={className} onError={() => setFailed(true)} />
  );
};

export const JellyfinCover = ({ itemId, className }: { itemId: string; className?: string }) => (
  <CoverImage src={`/api/integrations/jellyfin/items/${itemId}/image`} className={className} />
);

const JellyfinSongs = ({ library }: { library: SongLibrary | undefined }) => {
  const { bemClassName } = useBem('add-song');
  const t = useTranslations('admin.music');
  const upsert = useUpsertSongInCache();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const status = useQuery({
    queryKey: ['jellyfin'],
    queryFn: () => apiRequest('/api/integrations/jellyfin', jellyfinStatusSchema),
  });
  const connected = !!status.data?.connected;
  const results = useQuery({
    queryKey: ['jellyfin-search', 'audio', term],
    queryFn: () =>
      apiRequest('/api/integrations/jellyfin/items', jellyfinItemsSchema, {
        query: term ? { kind: 'audio', search: term } : { kind: 'audio' },
      }),
    enabled: connected,
    staleTime: 60_000,
  });
  const add = useMutation({
    mutationFn: (item: JellyfinItem) =>
      createSong({
        title: item.name.slice(0, 200),
        artist: item.artist?.slice(0, 200) ?? null,
        durationSeconds: item.durationSeconds,
        source: { provider: 'jellyfin', itemId: item.id },
      }),
    onSuccess: upsert,
  });
  const added = new Set(library?.songs.map(({ jellyfinItemId }) => jellyfinItemId).filter(Boolean));

  if (status.isPending) return <p className={bemClassName('muted')}>{t('loading')}</p>;

  if (!connected) {
    return (
      <Notice tone="info" title={t('jellyfin-not-connected')}>
        {t('jellyfin-not-connected-body')} <Link href="/dashboard/settings">{t('to-settings')}</Link>
      </Notice>
    );
  }

  return (
    <div className="admin-stack">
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
      {add.isError && <ErrorNotice error={add.error} />}
      <ul className={bemClassName('results')}>
        {results.data?.items.map((item) => {
          const isAdded = added.has(item.id);

          return (
            <li key={item.id} className={bemClassName('result')}>
              <JellyfinCover itemId={item.id} className={bemClassName('cover')} />
              <span className={bemClassName('result-text')}>
                <strong>{item.name}</strong>
                <span>
                  {[item.detail, item.durationSeconds ? formatTime(item.durationSeconds) : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <AdminButton
                size="sm"
                variant={isAdded ? 'ghost' : 'secondary'}
                icon={isAdded ? Check : Plus}
                disabled={isAdded || (add.isPending && add.variables?.id === item.id)}
                onClick={() => add.mutate(item)}>
                {isAdded ? t('added') : t('add')}
              </AdminButton>
            </li>
          );
        })}
      </ul>
      {results.data?.items.length === 0 && <p className={bemClassName('muted')}>{t('jellyfin-none')}</p>}
    </div>
  );
};

/** Spotify search (or a pasted track link), as the Jellyfin list: add several in a row. */
const SpotifySongs = ({ library, connected }: { library: SongLibrary | undefined; connected: boolean }) => {
  const { bemClassName } = useBem('add-song');
  const t = useTranslations('admin.music');
  const upsert = useUpsertSongInCache();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const results = useQuery({
    queryKey: ['spotify-search', term],
    queryFn: () => apiRequest('/api/integrations/spotify/tracks', spotifyTracksSchema, { query: { search: term } }),
    enabled: connected && term.length > 0,
    staleTime: 60_000,
  });
  const add = useMutation({
    mutationFn: (track: SpotifyTrack) =>
      createSong({
        title: track.title.slice(0, 200),
        artist: track.artist?.slice(0, 200) ?? null,
        durationSeconds: track.durationSeconds,
        source: { provider: 'spotify', trackId: track.id },
      }),
    onSuccess: upsert,
  });
  const added = new Set(library?.songs.map(({ spotifyTrackId }) => spotifyTrackId).filter(Boolean));

  if (!connected) {
    return (
      <Notice tone="info" title={t('spotify-not-connected')}>
        {t('spotify-not-connected-body')} <Link href="/dashboard/settings">{t('to-settings')}</Link>
      </Notice>
    );
  }

  return (
    <div className="admin-stack">
      <div className={bemClassName('search')}>
        <Search aria-hidden="true" />
        <input
          className="admin-control"
          type="search"
          placeholder={t('spotify-search')}
          aria-label={t('spotify-search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {results.isError && <ErrorNotice error={results.error} />}
      {add.isError && <ErrorNotice error={add.error} />}
      <ul className={bemClassName('results')}>
        {results.data?.tracks.map((track) => {
          const isAdded = added.has(track.id);

          return (
            <li key={track.id} className={bemClassName('result')}>
              <CoverImage src={track.imageUrl} className={bemClassName('cover')} />
              <span className={bemClassName('result-text')}>
                <strong>{track.title}</strong>
                <span>{[track.artist, formatTime(track.durationSeconds)].filter(Boolean).join(' · ')}</span>
              </span>
              <AdminButton
                size="sm"
                variant={isAdded ? 'ghost' : 'secondary'}
                icon={isAdded ? Check : Plus}
                disabled={isAdded || (add.isPending && add.variables?.id === track.id)}
                onClick={() => add.mutate(track)}>
                {isAdded ? t('added') : t('add')}
              </AdminButton>
            </li>
          );
        })}
      </ul>
      {term && results.data?.tracks.length === 0 && <p className={bemClassName('muted')}>{t('spotify-none')}</p>}
      {!term && <p className={bemClassName('muted')}>{t('spotify-hint')}</p>}
    </div>
  );
};

const LinkSong = ({ onAdded }: { onAdded: () => void }) => {
  const t = useTranslations('admin.music');
  const upsert = useUpsertSongInCache();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const payload = {
    title: title.trim(),
    artist: artist.trim() || null,
    source: { provider: 'url' as const, url: url.trim() },
  };
  const valid = createSongPayloadSchema.safeParse(payload).success;
  const urlValid = createSongPayloadSchema.shape.source.safeParse(payload.source).success;
  const add = useMutation({
    mutationFn: () => createSong(payload),
    onSuccess: (song) => {
      upsert(song);
      onAdded();
    },
  });

  return (
    <form
      className="admin-stack"
      onSubmit={(event) => {
        event.preventDefault();
        add.mutate();
      }}>
      <InputField
        label={t('link')}
        type="url"
        placeholder="https://example.com/song.mp3"
        hint={t('link-hint')}
        value={url}
        error={url.trim() && !urlValid ? t('link-invalid') : undefined}
        required
        onChange={(event) => setUrl(event.target.value)}
      />
      <InputField
        label={t('song-title')}
        value={title}
        maxLength={200}
        required
        onChange={(event) => setTitle(event.target.value)}
      />
      <InputField
        label={t('artist')}
        value={artist}
        maxLength={200}
        onChange={(event) => setArtist(event.target.value)}
      />
      {add.isError && <ErrorNotice error={add.error} />}
      <div>
        <AdminButton type="submit" variant="primary" icon={Plus} disabled={!valid || add.isPending}>
          {t('add')}
        </AdminButton>
      </div>
    </form>
  );
};

/** Adds songs from Jellyfin or Spotify (several in a row) or one from a link. Uploads have their own button. */
export const AddSongDialog = ({
  open,
  onClose,
  library,
}: {
  open: boolean;
  onClose: () => void;
  library: SongLibrary | undefined;
}) => {
  const t = useTranslations('admin.music');
  const tCommon = useTranslations('admin.common');
  const [provider, setProvider] = useState<'jellyfin' | 'spotify' | 'url'>('jellyfin');
  // Spotify only shows when the server has a Spotify app set up.
  const spotify = useQuery({
    queryKey: ['spotify'],
    queryFn: () => apiRequest('/api/integrations/spotify', spotifyStatusSchema),
    enabled: open,
  });

  return (
    <Dialog open={open} onClose={onClose} wide>
      <div className="admin-dialog__form">
        <h2 className="admin-dialog__title">{t('add-title')}</h2>
        <Segmented
          label={t('source')}
          value={provider}
          onChange={setProvider}
          options={[
            { value: 'jellyfin', label: 'Jellyfin', icon: Film },
            ...(spotify.data?.enabled ? [{ value: 'spotify' as const, label: 'Spotify', icon: Disc3 }] : []),
            { value: 'url', label: t('provider-url'), icon: Link2 },
          ]}
        />
        {provider === 'jellyfin' && <JellyfinSongs library={library} />}
        {provider === 'spotify' && <SpotifySongs library={library} connected={!!spotify.data?.connected} />}
        {provider === 'url' && <LinkSong onAdded={onClose} />}
        <div className="admin-dialog__actions">
          <AdminButton onClick={onClose}>{tCommon('close')}</AdminButton>
        </div>
      </div>
    </Dialog>
  );
};
