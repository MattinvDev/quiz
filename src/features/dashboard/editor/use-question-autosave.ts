'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { apiRequest } from '@/lib/api/client';
import type { EditorQuestion, EditorQuiz } from '@/types/editor';
import { okResponseSchema } from '@/types/quiz';

const SAVE_DELAY_MS = 700;

export const editorQueryKey = (quizId: string) => ['editor-quiz', quizId] as const;

export type SaveState = 'saved' | 'saving' | 'failed';

/**
 * Edits go straight into the React Query cache (so the list and form update at once) and are saved per question
 * after a short pause. Saves of one question run one after another and always send its latest state, so an older
 * request can never overwrite a newer one.
 */
export const useQuestionAutosave = (quizId: string) => {
  const queryClient = useQueryClient();
  const key = editorQueryKey(quizId);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const chains = useRef(new Map<string, Promise<void>>());
  const [busy, setBusy] = useState(0);
  const [failed, setFailed] = useState<Record<string, unknown>>({});

  const send = (questionId: string) => {
    const run = async () => {
      const question = queryClient.getQueryData<EditorQuiz>(key)?.questions.find(({ id }) => id === questionId);

      if (!question) return;

      const { id: _id, ...payload } = question;

      try {
        await apiRequest(`/api/questions/${questionId}`, okResponseSchema, { method: 'PUT', body: payload });
        setFailed(({ [questionId]: _done, ...rest }) => rest);
      } catch (error) {
        setFailed((current) => ({ ...current, [questionId]: error }));
      }
    };
    const next = (chains.current.get(questionId) ?? Promise.resolve()).then(run);

    chains.current.set(questionId, next);

    return next;
  };

  const flushOne = (questionId: string) => {
    const timer = timers.current.get(questionId);

    if (!timer) return Promise.resolve();

    clearTimeout(timer);
    timers.current.delete(questionId);

    return send(questionId).finally(() => setBusy((count) => count - 1));
  };

  const schedule = (questionId: string) => {
    const existing = timers.current.get(questionId);

    if (existing) clearTimeout(existing);
    else setBusy((count) => count + 1);

    timers.current.set(
      questionId,
      setTimeout(() => void flushOne(questionId), SAVE_DELAY_MS),
    );
  };

  /** Applies `recipe` to the question in the cache and schedules its save. */
  const editQuestion = (questionId: string, recipe: (question: EditorQuestion) => EditorQuestion) => {
    queryClient.setQueryData<EditorQuiz>(
      key,
      (quiz) =>
        quiz && {
          ...quiz,
          questions: quiz.questions.map((question) => (question.id === questionId ? recipe(question) : question)),
        },
    );
    schedule(questionId);
  };

  /** Saves a question that exists only in the cache so far (a fresh copy). */
  const saveNow = (questionId: string) => {
    setBusy((count) => count + 1);
    void send(questionId).finally(() => setBusy((count) => count - 1));
  };

  /** Drops a pending save (the question is being deleted). */
  const cancel = (questionId: string) => {
    const timer = timers.current.get(questionId);

    if (timer) {
      clearTimeout(timer);
      timers.current.delete(questionId);
      setBusy((count) => count - 1);
    }

    setFailed(({ [questionId]: _gone, ...rest }) => rest);
  };

  const flushAll = () => Promise.all([...timers.current.keys()].map(flushOne));

  const retryFailed = () => Object.keys(failed).forEach(saveNow);

  const state: SaveState = Object.keys(failed).length > 0 ? 'failed' : busy > 0 ? 'saving' : 'saved';

  // Warn before closing the tab with unsaved edits; save what is pending when leaving the editor in the app.
  useEffect(() => {
    if (state === 'saved') return;

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener('beforeunload', warn);

    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);

  useEffect(() => {
    const pending = timers.current;

    return () => {
      for (const [questionId, timer] of pending) {
        clearTimeout(timer);
        void send(questionId);
      }
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- runs once on unmount; send reads the latest cache itself
  }, []);

  return { editQuestion, saveNow, cancel, flushAll, retryFailed, state, failed };
};
