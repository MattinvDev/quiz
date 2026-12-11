'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudAlert, CloudCheck, LoaderCircle, MessageCircleQuestion, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import type { GameSummary } from '@/lib/quizzes/dashboard-data';
import { useBem } from '@/shared/hooks/useBem';
import {
  ANSWER_COUNT,
  createdSchema,
  EditorQuestion,
  EditorQuiz,
  editorQuizSchema,
  questionIssues,
} from '@/types/editor';
import { okResponseSchema } from '@/types/quiz';

import GamesTable from '../games/games-table';
import { useStartGame } from '../hooks/use-game-actions';
import AdminButton from '../ui/admin-button';
import Card from '../ui/card';
import ConfirmDialog from '../ui/confirm-dialog';
import EmptyState from '../ui/empty-state';
import { ErrorNotice, Notice } from '../ui/notice';
import PageHeader from '../ui/page-header';
import QuestionForm from './question-form';
import QuestionList from './question-list';
import QuizMusicTab from './quiz-music';
import QuizPlotTwists from './quiz-plot-twists';
import QuizSettings, { type QuizSettingsPatch } from './quiz-settings';
import { editorQueryKey, SaveState, useQuestionAutosave } from './use-question-autosave';

import './quiz-editor.scss';

type Tab = 'questions' | 'music' | 'ending' | 'settings' | 'games';

type QuizEditorProps = { initialQuiz: EditorQuiz; games: GameSummary[] };

const blankQuestion = (id: string, type: 'abcd' | 'video', languages: string[]): EditorQuestion => ({
  id,
  type,
  durationSeconds: 20,
  correctAnswerIndex: 0,
  media: null,
  image: null,
  translations: Object.fromEntries(
    languages.map((language) => [language, { text: '', answers: Array.from({ length: ANSWER_COUNT }, () => '') }]),
  ),
});

const SaveIndicator = ({ state, onRetry }: { state: SaveState; onRetry: () => void }) => {
  const t = useTranslations('admin.editor');
  const { bemClassName, bemClassNames } = useBem('save-indicator');

  if (state === 'failed') {
    return (
      <button type="button" className={bemClassNames(bemClassName(), bemClassName(null, 'failed'))} onClick={onRetry}>
        <CloudAlert aria-hidden="true" />
        {t('save-failed')}
      </button>
    );
  }

  return (
    <output className={bemClassName()}>
      {state === 'saving' ? (
        <LoaderCircle aria-hidden="true" className={bemClassName('spin')} />
      ) : (
        <CloudCheck aria-hidden="true" />
      )}
      {state === 'saving' ? t('saving') : t('saved')}
    </output>
  );
};

/** The dashboard's quiz editor: questions (autosaved), music per screen, quiz settings, and the quiz's games. */
const QuizEditor = ({ initialQuiz, games }: QuizEditorProps) => {
  const { bemClassName, bemClassNames } = useBem('quiz-editor');
  const t = useTranslations('admin.editor');
  const tNav = useTranslations('admin.nav');
  const router = useRouter();
  const queryClient = useQueryClient();
  const key = editorQueryKey(initialQuiz.id);
  const { data: quiz } = useQuery({
    queryKey: key,
    queryFn: () => apiRequest(`/api/quizzes/${initialQuiz.id}`, editorQuizSchema),
    initialData: initialQuiz,
    // Local edits are the truth until they are saved; never let a refetch overwrite them.
    staleTime: Infinity,
  });
  const autosave = useQuestionAutosave(quiz.id);
  const startGame = useStartGame();
  const [tab, setTab] = useState<Tab>('questions');
  const [selectedId, setSelectedId] = useState(quiz.questions[0]?.id);
  const [deleting, setDeleting] = useState<EditorQuestion | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const setQuiz = (recipe: (current: EditorQuiz) => EditorQuiz) =>
    queryClient.setQueryData<EditorQuiz>(key, (current) => current && recipe(current));

  const selected = quiz.questions.find(({ id }) => id === selectedId) ?? quiz.questions[0];
  const selectedIndex = selected ? quiz.questions.indexOf(selected) : -1;
  const incomplete = quiz.questions.filter((question) => questionIssues(question, quiz.languages).length > 0).length;
  const openGame = games.find(({ status }) => status !== 'finished');
  const locked = quiz.hasRunningGame;

  const run = useMutation({
    mutationFn: (action: () => Promise<void>) => action(),
    onMutate: () => setActionError(null),
    onError: setActionError,
  });

  const addQuestion = (type: 'abcd' | 'video') =>
    run.mutate(async () => {
      const { id } = await apiRequest(`/api/quizzes/${quiz.id}/questions`, createdSchema, {
        method: 'POST',
        body: { type },
      });

      setQuiz((current) => ({
        ...current,
        questions: [...current.questions, blankQuestion(id, type, current.languages)],
      }));
      setSelectedId(id);
    });

  const duplicateQuestion = (question: EditorQuestion) =>
    run.mutate(async () => {
      const { id } = await apiRequest(`/api/questions/${question.id}/duplicate`, createdSchema, { method: 'POST' });

      setQuiz((current) => {
        const questions = [...current.questions];

        questions.splice(questions.findIndex(({ id: other }) => other === question.id) + 1, 0, { ...question, id });

        return { ...current, questions };
      });
      setSelectedId(id);
      // The server copied the last saved state; send the copy as it is on screen.
      autosave.saveNow(id);
    });

  const deleteQuestion = (question: EditorQuestion) =>
    run.mutate(async () => {
      autosave.cancel(question.id);
      await apiRequest(`/api/questions/${question.id}`, okResponseSchema, { method: 'DELETE' });

      const index = quiz.questions.indexOf(question);
      const remaining = quiz.questions.filter(({ id }) => id !== question.id);

      setQuiz((current) => ({ ...current, questions: current.questions.filter(({ id }) => id !== question.id) }));
      setSelectedId(remaining[Math.min(index, remaining.length - 1)]?.id);
      setDeleting(null);
    });

  const reorder = (questionIds: string[]) => {
    const previous = quiz.questions;
    const byId = new Map(previous.map((question) => [question.id, question]));

    setQuiz((current) => ({ ...current, questions: questionIds.map((id) => byId.get(id) as EditorQuestion) }));
    run.mutate(async () => {
      try {
        await apiRequest(`/api/quizzes/${quiz.id}/questions/order`, okResponseSchema, {
          method: 'PUT',
          body: { questionIds },
        });
      } catch (error) {
        setQuiz((current) => ({ ...current, questions: previous }));
        throw error;
      }
    });
  };

  const move = (delta: -1 | 1) => {
    const ids = quiz.questions.map(({ id }) => id);
    const target = selectedIndex + delta;

    if (target < 0 || target >= ids.length) return;

    [ids[selectedIndex], ids[target]] = [ids[target], ids[selectedIndex]];
    reorder(ids);
  };

  const saveSettings = async (patch: QuizSettingsPatch) => {
    // Pending text edits go first, so a language change can't race with them.
    await autosave.flushAll();

    const saved = await apiRequest(`/api/quizzes/${quiz.id}`, editorQuizSchema, { method: 'PATCH', body: patch });

    setQuiz((current) => ({
      ...current,
      title: saved.title,
      languages: saved.languages,
      screenLayout: saved.screenLayout,
      background: saved.background,
      plotTwists: saved.plotTwists,
      questions: current.questions.map((question) => ({
        ...question,
        translations: Object.fromEntries(
          Object.entries(question.translations).filter(([language]) => saved.languages.includes(language)),
        ),
      })),
    }));
    router.refresh();
  };

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'questions', label: t('tab-questions'), count: quiz.questions.length },
    { value: 'music', label: t('tab-music') },
    { value: 'ending', label: t('tab-ending') },
    { value: 'settings', label: t('tab-settings') },
    { value: 'games', label: t('tab-games'), count: games.length },
  ];

  return (
    <div className={bemClassName()}>
      <PageHeader
        crumbs={[{ label: tNav('quizzes'), href: '/dashboard/quizzes' }]}
        title={quiz.title}
        description={
          <>
            {t('summary', { count: quiz.questions.length })} ·{' '}
            {quiz.languages.map((code) => code.toUpperCase()).join(' · ')}
          </>
        }
        actions={
          <>
            <SaveIndicator state={autosave.state} onRetry={autosave.retryFailed} />
            {openGame ? (
              <AdminButton variant="primary" icon={Play} href={`/games/${openGame.id}/host`}>
                {t('resume-game')}
              </AdminButton>
            ) : (
              <AdminButton
                variant="primary"
                icon={Play}
                disabled={
                  startGame.isPending || quiz.questions.length === 0 || incomplete > 0 || autosave.state !== 'saved'
                }
                title={incomplete > 0 ? t('start-blocked', { count: incomplete }) : undefined}
                onClick={() => startGame.mutate(quiz.id)}>
                {t('start-game')}
              </AdminButton>
            )}
          </>
        }
      />

      <div role="tablist" aria-label={t('tabs')} className={bemClassName('tabs')}>
        {tabs.map(({ value, label, count }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={bemClassNames(bemClassName('tab'), bemClassName('tab', 'active', tab === value))}
            onClick={() => setTab(value)}>
            {label}
            {count !== undefined && <span className={bemClassName('count')}>{count}</span>}
          </button>
        ))}
      </div>

      <div className="admin-stack">
        {startGame.isError && <ErrorNotice error={startGame.error} />}
        {actionError !== null && <ErrorNotice error={actionError} />}
        {autosave.state === 'failed' && (
          <ErrorNotice
            error={Object.values(autosave.failed)[0]}
            action={
              <AdminButton size="sm" onClick={autosave.retryFailed}>
                {t('retry')}
              </AdminButton>
            }
          />
        )}

        {tab === 'questions' && (
          <>
            {locked && (
              <Notice tone="warning" title={t('locked-title')}>
                {t('locked-body')}
              </Notice>
            )}
            {incomplete > 0 && quiz.questions.length > 0 && (
              <Notice tone="info">{t('incomplete-notice', { count: incomplete })}</Notice>
            )}
            {quiz.questions.length === 0 ? (
              <Card>
                <EmptyState
                  icon={MessageCircleQuestion}
                  title={t('empty-title')}
                  action={
                    <AdminButton
                      variant="primary"
                      onClick={() => addQuestion('abcd')}
                      disabled={run.isPending || locked}>
                      {t('add-first')}
                    </AdminButton>
                  }>
                  {t('empty-body')}
                </EmptyState>
              </Card>
            ) : (
              <div className={bemClassName('workspace')}>
                <Card flush className={bemClassName('list')}>
                  <QuestionList
                    questions={quiz.questions}
                    languages={quiz.languages}
                    selectedId={selected?.id}
                    locked={locked}
                    adding={run.isPending}
                    onSelect={setSelectedId}
                    onAdd={addQuestion}
                    onReorder={reorder}
                  />
                </Card>
                {selected && (
                  <Card className={bemClassName('form')}>
                    <QuestionForm
                      question={selected}
                      number={selectedIndex + 1}
                      total={quiz.questions.length}
                      languages={quiz.languages}
                      imageFolder={quiz.imageFolder}
                      locked={locked}
                      onChange={(recipe) => autosave.editQuestion(selected.id, recipe)}
                      onMove={move}
                      onDuplicate={() => duplicateQuestion(selected)}
                      onDelete={() => setDeleting(selected)}
                    />
                  </Card>
                )}
              </div>
            )}
          </>
        )}

        {tab === 'music' && <QuizMusicTab quizId={quiz.id} />}

        {tab === 'ending' && <QuizPlotTwists quiz={quiz} onSave={saveSettings} />}

        {tab === 'settings' && <QuizSettings quiz={quiz} gameCount={games.length} onSave={saveSettings} />}

        {tab === 'games' && (
          <Card flush>
            {games.length === 0 ? (
              <EmptyState icon={Play} title={t('no-games-title')}>
                {t('no-games-body')}
              </EmptyState>
            ) : (
              <GamesTable games={games} showQuiz={false} />
            )}
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        title={t('delete-title', { number: deleting ? quiz.questions.indexOf(deleting) + 1 : 0 })}
        confirmLabel={t('delete')}
        destructive
        pending={run.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteQuestion(deleting)}>
        {t('delete-body')}
      </ConfirmDialog>
    </div>
  );
};

export default QuizEditor;
