'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListMusic, Music, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useBem } from '@/shared/hooks/useBem';
import { MUSIC_SLOTS, MusicSlot, QuizMusic, Song } from '@/types/music';

import { getQuizMusic, getSongLibrary, quizMusicQueryKey, setQuizMusic, songsQueryKey } from '../music/music-api';
import { Dialog } from '../music/song-dialogs';
import { PreviewButton, useSongPreview } from '../music/song-preview';
import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import EmptyState from '../ui/empty-state';
import { ErrorNotice } from '../ui/notice';

import '../music/music-library.scss';

const songLabel = (song: Song) => (song.artist ? `${song.artist} – ${song.title}` : song.title);

/** Search-and-tick list of the library for one screen; saves the whole selection at once. */
const SongPicker = ({
  slot,
  songs,
  selected,
  pending,
  error,
  onSave,
  onClose,
}: {
  slot: MusicSlot;
  songs: Song[];
  selected: string[];
  pending: boolean;
  error: unknown;
  onSave: (songIds: string[]) => void;
  onClose: () => void;
}) => {
  const { bemClassName } = useBem('song-picker');
  const t = useTranslations('admin.quiz-music');
  const tCommon = useTranslations('admin.common');
  const [chosen, setChosen] = useState(() => new Set(selected));
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = term ? songs.filter((song) => songLabel(song).toLowerCase().includes(term)) : songs;
  const toggle = (id: string) =>
    setChosen((current) => {
      const next = new Set(current);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });

  return (
    <form
      className="admin-dialog__form"
      onSubmit={(event) => {
        event.preventDefault();
        // Keep library order, so the list in the card matches the library.
        onSave(songs.filter(({ id }) => chosen.has(id)).map(({ id }) => id));
      }}>
      <h2 className="admin-dialog__title">{t('picker-title', { screen: t(`slot-${slot}`) })}</h2>
      <div className="add-song__search">
        <Search aria-hidden="true" />
        <input
          className="admin-control"
          type="search"
          placeholder={t('search')}
          aria-label={t('search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className={bemClassName('toolbar')}>
        <span>{t('chosen', { count: chosen.size })}</span>
        <AdminButton size="sm" variant="ghost" onClick={() => setChosen(new Set(songs.map(({ id }) => id)))}>
          {t('all')}
        </AdminButton>
        <AdminButton size="sm" variant="ghost" onClick={() => setChosen(new Set())}>
          {t('none')}
        </AdminButton>
      </div>
      <ul className={bemClassName('list')}>
        {visible.map((song) => (
          <li key={song.id}>
            <label className={bemClassName('option')}>
              <input type="checkbox" checked={chosen.has(song.id)} onChange={() => toggle(song.id)} />
              <span className={bemClassName('option-text')}>
                <strong>{song.title}</strong>
                {song.artist && <span>{song.artist}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="add-song__muted">{t('no-match')}</p>}
      {error ? <ErrorNotice error={error} /> : null}
      <div className="admin-dialog__actions">
        <AdminButton onClick={onClose}>{tCommon('cancel')}</AdminButton>
        <AdminButton type="submit" variant="primary" disabled={pending}>
          {t('save')}
        </AdminButton>
      </div>
    </form>
  );
};

/** The quiz editor's Music tab: which library songs each screen of the big screen may play. */
const QuizMusicTab = ({ quizId }: { quizId: string }) => {
  const { bemClassName } = useBem('quiz-music');
  const t = useTranslations('admin.quiz-music');
  const queryClient = useQueryClient();
  const [picking, setPicking] = useState<MusicSlot | null>(null);
  const library = useQuery({ queryKey: songsQueryKey, queryFn: getSongLibrary });
  const music = useQuery({ queryKey: quizMusicQueryKey(quizId), queryFn: () => getQuizMusic(quizId) });
  const preview = useSongPreview();
  const save = useMutation({
    mutationFn: ({ slot, songIds }: { slot: MusicSlot; songIds: string[] }) => setQuizMusic(quizId, slot, songIds),
    onSuccess: (saved: QuizMusic) => {
      queryClient.setQueryData(quizMusicQueryKey(quizId), saved);
      // The library shows in how many quizzes each song is used.
      void queryClient.invalidateQueries({ queryKey: songsQueryKey });
      setPicking(null);
    },
  });
  const songs = library.data?.songs ?? [];
  const byId = new Map(songs.map((song) => [song.id, song]));

  if (library.isError || music.isError) return <ErrorNotice error={library.error ?? music.error} />;
  if (library.isPending || music.isPending) return <p className="add-song__muted">{t('loading')}</p>;

  if (songs.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Music}
          title={t('empty-title')}
          action={
            <AdminButton variant="primary" icon={ListMusic} href="/dashboard/music">
              {t('to-library')}
            </AdminButton>
          }>
          {t('empty-body')}
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className={`admin-stack ${bemClassName()}`}>
      <p className="add-song__muted">{t('intro')}</p>
      {save.isError && !picking && <ErrorNotice error={save.error} />}
      <div className={bemClassName('grid')}>
        {MUSIC_SLOTS.map((slot) => {
          const selected = (music.data.slots[slot] ?? []).flatMap((id) => byId.get(id) ?? []);

          return (
            <Card
              key={slot}
              title={t(`slot-${slot}`)}
              actions={
                <AdminButton size="sm" icon={ListMusic} onClick={() => setPicking(slot)}>
                  {t('choose')}
                </AdminButton>
              }>
              <div className={bemClassName('slot')}>
                <p className="add-song__muted">{t(`slot-${slot}-body`)}</p>
                {selected.length === 0 ? (
                  <p className={bemClassName('silent')}>{t('silent')}</p>
                ) : (
                  <ul className={bemClassName('songs')}>
                    {selected.map((song) => (
                      <li key={song.id} className={bemClassName('song')}>
                        <PreviewButton
                          playing={preview.playingId === song.id}
                          external={song.provider === 'spotify'}
                          onClick={() => preview.toggle(song)}
                        />
                        <span className={bemClassName('song-label')}>{songLabel(song)}</span>
                        <AdminButton
                          size="sm"
                          variant="ghost"
                          icon={X}
                          iconOnly
                          label={t('remove')}
                          disabled={save.isPending}
                          onClick={() =>
                            save.mutate({
                              slot,
                              songIds: selected.filter(({ id }) => id !== song.id).map(({ id }) => id),
                            })
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      <Dialog open={!!picking} onClose={() => setPicking(null)} wide>
        {picking && (
          <SongPicker
            slot={picking}
            songs={songs}
            selected={music.data.slots[picking] ?? []}
            pending={save.isPending}
            error={save.isError ? save.error : null}
            onSave={(songIds) => save.mutate({ slot: picking, songIds })}
            onClose={() => setPicking(null)}
          />
        )}
      </Dialog>
    </div>
  );
};

export default QuizMusicTab;
