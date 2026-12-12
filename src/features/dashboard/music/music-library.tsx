'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, CloudUpload, Disc3, Film, Link2, Music, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { DragEvent, useRef, useState } from 'react';

import { toApiError } from '@/lib/api/api-error';
import { useBem } from '@/shared/hooks/useBem';
import { MAX_SONG_BYTES, Song, SongLibrary } from '@/types/music';

import { formatTime } from '../editor/clip-picker';
import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import ConfirmDialog from '../ui/confirm-dialog';
import EmptyState from '../ui/empty-state';
import { ErrorNotice, Notice } from '../ui/notice';
import PageHeader from '../ui/page-header';
import Pill from '../ui/pill';
import { deleteSong, getSongLibrary, SongFileError, songsQueryKey, uploadSong } from './music-api';
import { AddSongDialog, CoverImage, EditSongDialog, JellyfinCover, useUpsertSongInCache } from './song-dialogs';
import { PreviewButton, useSongPreview } from './song-preview';

import './music-library.scss';

type UploadItem = { key: string; name: string; progress: number; error?: string };

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;

const PROVIDER_ICONS = { upload: Upload, url: Link2, jellyfin: Film, spotify: Disc3 };

/** Uploads files one after another (each shows its own progress) and adds them to the library. */
const useSongUploads = (userId: string) => {
  const t = useTranslations('admin.music');
  const queryClient = useQueryClient();
  const upsert = useUpsertSongInCache();
  const [items, setItems] = useState<UploadItem[]>([]);
  const patch = (key: string, change: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));

  const start = async (files: File[]) => {
    const queued = files.map((file, index) => ({ file, key: `${Date.now()}-${index}-${file.name}` }));

    setItems((current) => [
      ...current.filter((item) => item.error === undefined && item.progress < 100),
      ...queued.map(({ file, key }) => ({ key, name: file.name, progress: 0 })),
    ]);

    for (const { file, key } of queued) {
      try {
        const library = queryClient.getQueryData<SongLibrary>(songsQueryKey);

        // The server checks this too, but its refusal reaches us only as a generic Blob error.
        if (library && (library.songs.length >= library.maxSongs || library.usedBytes + file.size > library.maxBytes)) {
          throw new SongFileError('full');
        }

        upsert(await uploadSong(file, userId, (progress) => patch(key, { progress: Math.min(99, progress) })));
        setItems((current) => current.filter((item) => item.key !== key));
      } catch (error) {
        const message =
          error instanceof SongFileError
            ? t(`upload-${error.reason}`, { max: megabytes(MAX_SONG_BYTES) })
            : error instanceof Error && error.message.startsWith('Vercel Blob')
              ? t('upload-failed')
              : toApiError(error).message || t('upload-failed');

        patch(key, { error: message });
      }
    }
  };

  return { items, start, dismiss: (key: string) => setItems((current) => current.filter((item) => item.key !== key)) };
};

/** The account's music library: upload, add from Jellyfin or a link, preview, rename, set a start time, delete. */
const MusicLibrary = ({ userId }: { userId: string }) => {
  const { bemClassName, bemClassNames } = useBem('music-library');
  const t = useTranslations('admin.music');
  const format = useFormatter();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState<Song | null>(null);
  const [dragging, setDragging] = useState(false);
  const library = useQuery({ queryKey: songsQueryKey, queryFn: getSongLibrary });
  const uploads = useSongUploads(userId);
  const preview = useSongPreview();
  const remove = useMutation({
    mutationFn: (song: Song) => deleteSong(song.id),
    onSuccess: (_data, song) => {
      if (preview.playingId === song.id) preview.stop();

      queryClient.setQueryData<SongLibrary>(
        songsQueryKey,
        (current) =>
          current && {
            ...current,
            usedBytes: current.usedBytes - (song.sizeBytes ?? 0),
            songs: current.songs.filter(({ id }) => id !== song.id),
          },
      );
      void queryClient.invalidateQueries({ queryKey: ['quiz-music'] });
      setDeleting(null);
    },
  });
  const data = library.data;
  const canUpload = !!data?.uploadsEnabled;
  const startUploads = (files: FileList | File[] | null) => {
    if (canUpload && files && files.length > 0) void uploads.start([...files]);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    startUploads(event.dataTransfer.files);
  };
  const dropProps = canUpload
    ? {
        onDragOver: (event: DragEvent) => {
          event.preventDefault();
          setDragging(true);
        },
        onDragLeave: () => setDragging(false),
        onDrop,
      }
    : {};

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <>
            <AdminButton icon={Plus} onClick={() => setAdding(true)}>
              {t('add-song')}
            </AdminButton>
            <AdminButton
              variant="primary"
              icon={CloudUpload}
              disabled={!canUpload}
              title={data && !canUpload ? t('uploads-off') : undefined}
              onClick={() => fileInput.current?.click()}>
              {t('upload')}
            </AdminButton>
            <input
              ref={fileInput}
              type="file"
              accept="audio/*"
              multiple
              hidden
              onChange={(event) => {
                startUploads(event.target.files);
                event.target.value = '';
              }}
            />
          </>
        }
      />
      <div className={bemClassNames('admin-stack', bemClassName())} {...dropProps}>
        {library.isError && <ErrorNotice error={library.error} />}
        {data && !canUpload && <Notice tone="info">{t('uploads-off')}</Notice>}
        {data && (
          <div className={bemClassName('usage')}>
            <span>
              {t('usage', { count: data.songs.length, max: data.maxSongs })}
              {canUpload && ` · ${t('storage', { used: megabytes(data.usedBytes), max: megabytes(data.maxBytes) })}`}
            </span>
            {canUpload && (
              <span className={bemClassName('meter')} aria-hidden="true">
                <span style={{ inlineSize: `${Math.min(100, (data.usedBytes / data.maxBytes) * 100)}%` }} />
              </span>
            )}
          </div>
        )}
        {uploads.items.length > 0 && (
          <ul className={bemClassName('uploads')}>
            {uploads.items.map((item) => (
              <li
                key={item.key}
                className={bemClassNames(bemClassName('upload'), bemClassName('upload', 'failed', !!item.error))}>
                {item.error ? <CircleAlert aria-hidden="true" /> : <CloudUpload aria-hidden="true" />}
                <span className={bemClassName('upload-text')}>
                  <strong>{item.name}</strong>
                  <span>{item.error ?? t('uploading', { progress: Math.round(item.progress) })}</span>
                </span>
                {item.error ? (
                  <AdminButton size="sm" variant="ghost" onClick={() => uploads.dismiss(item.key)}>
                    {t('dismiss')}
                  </AdminButton>
                ) : (
                  <span className={bemClassName('meter')} aria-hidden="true">
                    <span style={{ inlineSize: `${item.progress}%` }} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        <Card flush className={bemClassNames(bemClassName('card'), bemClassName('card', 'dragging', dragging))}>
          {library.isPending ? (
            <p className={bemClassName('loading')}>{t('loading')}</p>
          ) : !data || data.songs.length === 0 ? (
            <EmptyState
              icon={Music}
              title={t('empty-title')}
              action={
                canUpload ? (
                  <AdminButton variant="primary" icon={CloudUpload} onClick={() => fileInput.current?.click()}>
                    {t('upload')}
                  </AdminButton>
                ) : (
                  <AdminButton variant="primary" icon={Plus} onClick={() => setAdding(true)}>
                    {t('add-song')}
                  </AdminButton>
                )
              }>
              {canUpload ? t('empty-body-upload') : t('empty-body')}
            </EmptyState>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>
                      <span className="sr-only">{t('play')}</span>
                    </th>
                    <th>{t('col-song')}</th>
                    <th>{t('col-source')}</th>
                    <th>{t('col-length')}</th>
                    <th>{t('col-start')}</th>
                    <th>{t('col-quizzes')}</th>
                    <th>{t('col-added')}</th>
                    <th>
                      <span className="sr-only">{t('col-actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.songs.map((song) => {
                    const ProviderIcon = PROVIDER_ICONS[song.provider];

                    return (
                      <tr key={song.id}>
                        <td className={bemClassName('play-cell')}>
                          <PreviewButton
                            playing={preview.playingId === song.id}
                            external={song.provider === 'spotify'}
                            onClick={() => preview.toggle(song)}
                          />
                        </td>
                        <td>
                          <span className={bemClassName('song')}>
                            {song.jellyfinItemId ? (
                              <JellyfinCover itemId={song.jellyfinItemId} className={bemClassName('cover')} />
                            ) : song.coverUrl ? (
                              <CoverImage src={song.coverUrl} className={bemClassName('cover')} />
                            ) : (
                              <span className={bemClassName('cover')}>
                                <Music aria-hidden="true" />
                              </span>
                            )}
                            <span className={bemClassName('song-text')}>
                              <strong>{song.title}</strong>
                              {song.artist && <span>{song.artist}</span>}
                            </span>
                          </span>
                        </td>
                        <td>
                          <Pill>
                            <ProviderIcon aria-hidden="true" className={bemClassName('pill-icon')} />
                            {t(`provider-${song.provider}`)}
                            {song.sizeBytes ? ` · ${megabytes(song.sizeBytes)}` : ''}
                          </Pill>
                        </td>
                        <td className="admin-table__muted">
                          {song.durationSeconds ? formatTime(song.durationSeconds) : '–'}
                        </td>
                        <td className="admin-table__muted">
                          {song.startSeconds ? formatTime(song.startSeconds) : '0:00'}
                        </td>
                        <td className="admin-table__muted">
                          {song.quizCount > 0 ? t('in-quizzes', { count: song.quizCount }) : '–'}
                        </td>
                        <td className="admin-table__muted">{format.relativeTime(new Date(song.createdAt))}</td>
                        <td>
                          <div className="admin-table__actions">
                            <AdminButton
                              size="sm"
                              variant="ghost"
                              icon={Pencil}
                              iconOnly
                              label={t('edit')}
                              onClick={() => setEditing(song)}
                            />
                            <AdminButton
                              size="sm"
                              variant="ghost"
                              icon={Trash2}
                              iconOnly
                              label={t('delete')}
                              onClick={() => setDeleting(song)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {canUpload && (
            <p className={bemClassName('drop-hint')}>{t('drop-hint', { max: megabytes(MAX_SONG_BYTES) })}</p>
          )}
        </Card>
      </div>
      <AddSongDialog open={adding} onClose={() => setAdding(false)} library={data} />
      <EditSongDialog song={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title={t('delete-title', { title: deleting?.title ?? '' })}
        confirmLabel={t('delete')}
        destructive
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}>
        {deleting && deleting.quizCount > 0 ? t('delete-body-used', { count: deleting.quizCount }) : t('delete-body')}
        {remove.isError && <ErrorNotice error={remove.error} />}
      </ConfirmDialog>
    </>
  );
};

export default MusicLibrary;
