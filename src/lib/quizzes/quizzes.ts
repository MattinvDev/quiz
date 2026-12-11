import 'server-only';
import { and, asc, eq, gt, inArray, notInArray, sql } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/db';
import { games, questions, questionTranslations, quizzes } from '@/db/schema';
import { HttpError } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import { assertOwnImageUpload, imageUploadPrefix, imageUploadsEnabled, releaseImages } from '@/lib/media/images';
import {
  ANSWER_COUNT,
  createQuizPayloadSchema,
  EditorQuestion,
  EditorQuiz,
  questionIssues,
  UpdateQuestionPayload,
  updateQuizPayloadSchema,
} from '@/types/editor';
import { resolvePlotTwists } from '@/types/plot-twists';
import { DEFAULT_QUIZ_BACKGROUND } from '@/types/quiz-backgrounds';

type QuestionRow = typeof questions.$inferSelect & { translations: (typeof questionTranslations.$inferSelect)[] };

export const requireUserId = async () => {
  const session = await getSession();

  if (!session) throw new HttpError(401, 'Sign in to edit quizzes.');

  return session.user.id;
};

/** The quiz, after checking that the signed-in user owns it. Someone else's quiz is a 404, so ids don't leak. */
export const requireQuizOwner = async (quizId: string) => {
  const userId = await requireUserId();
  const quiz = await db.query.quizzes.findFirst({ where: eq(quizzes.id, quizId) });

  if (!quiz || quiz.ownerId !== userId) throw new HttpError(404, 'Quiz not found.');

  return quiz;
};

export const requireQuestionOwner = async (questionId: string) => {
  const userId = await requireUserId();
  const question = await db.query.questions.findFirst({ where: eq(questions.id, questionId), with: { quiz: true } });

  if (!question || question.quiz.ownerId !== userId) throw new HttpError(404, 'Question not found.');

  return question;
};

const hasRunningGame = async (quizId: string) =>
  !!(await db.query.games.findFirst({
    where: and(eq(games.quizId, quizId), eq(games.status, 'running')),
    columns: { id: true },
  }));

/**
 * A running game points at questions by position, so adding, removing or reordering would change the question
 * players are on. Text edits are fine.
 */
const assertNoRunningGame = async (quizId: string) => {
  if (await hasRunningGame(quizId)) {
    throw new HttpError(409, 'A game of this quiz is running. End it under Games before changing the question order.');
  }
};

const emptyTranslation = () => ({ text: '', answers: Array.from({ length: ANSWER_COUNT }, () => '') });

export const toEditorQuestion = (row: QuestionRow): EditorQuestion => ({
  id: row.id,
  type: row.type,
  durationSeconds: row.durationSeconds,
  correctAnswerIndex: row.correctAnswerIndex,
  media: row.media,
  image: row.image,
  translations: Object.fromEntries(
    row.translations.map(({ language, text, answers }) => [
      language,
      // Imported questions may have fewer answers; the editor always works with four.
      { text, answers: Array.from({ length: ANSWER_COUNT }, (_, index) => answers[index] ?? '') },
    ]),
  ),
});

export const loadQuestions = (quizId: string): Promise<QuestionRow[]> =>
  db.query.questions.findMany({
    where: eq(questions.quizId, quizId),
    orderBy: [asc(questions.position)],
    with: { translations: true },
  });

export const getEditorQuiz = async (quizId: string): Promise<EditorQuiz> => {
  const quiz = await requireQuizOwner(quizId);

  return {
    id: quiz.id,
    title: quiz.title,
    languages: quiz.languages,
    screenLayout: quiz.theme.screenLayout ?? 'stage',
    background: quiz.theme.background ?? DEFAULT_QUIZ_BACKGROUND,
    plotTwists: resolvePlotTwists(quiz.plotTwists),
    hasRunningGame: await hasRunningGame(quiz.id),
    imageFolder: imageUploadsEnabled() ? imageUploadPrefix(quiz.ownerId) : null,
    questions: (await loadQuestions(quiz.id)).map(toEditorQuestion),
  };
};

/** Problems that keep the quiz from being played; empty when a game can start. */
export const quizPlayIssues = async (quizId: string, languages: string[]) => {
  const rows = await loadQuestions(quizId);

  if (rows.length === 0) return ['This quiz has no questions yet.'];

  return rows.flatMap((row, index) =>
    questionIssues(toEditorQuestion(row), languages).length > 0 ? [`Question ${index + 1} is not complete.`] : [],
  );
};

export const createQuiz = async (input: z.infer<typeof createQuizPayloadSchema>) => {
  const ownerId = await requireUserId();
  const [quiz] = await db
    .insert(quizzes)
    .values({ ownerId, title: input.title, languages: [...new Set(input.languages)] })
    .returning({ id: quizzes.id });

  return quiz;
};

export const updateQuiz = async (quizId: string, input: z.infer<typeof updateQuizPayloadSchema>) => {
  const quiz = await requireQuizOwner(quizId);

  const languages = input.languages ? [...new Set(input.languages)] : undefined;

  await db.transaction(async (tx) => {
    await tx
      .update(quizzes)
      .set({
        ...(input.title ? { title: input.title } : {}),
        ...(languages ? { languages } : {}),
        ...(input.screenLayout || input.background
          ? {
              theme: {
                ...quiz.theme,
                ...(input.screenLayout ? { screenLayout: input.screenLayout } : {}),
                ...(input.background ? { background: input.background } : {}),
              },
            }
          : {}),
        // A running game keeps the copy it took when it started.
        ...(input.plotTwists ? { plotTwists: { ...quiz.plotTwists, ...input.plotTwists } } : {}),
      })
      .where(eq(quizzes.id, quizId));

    if (languages) {
      // Texts of a removed language go with it (the editor asks first).
      await tx
        .delete(questionTranslations)
        .where(
          and(
            inArray(
              questionTranslations.questionId,
              tx.select({ id: questions.id }).from(questions).where(eq(questions.quizId, quizId)),
            ),
            notInArray(questionTranslations.language, languages),
          ),
        );
    }
  });
};

/** Deletes the quiz with all its questions and games. */
export const deleteQuiz = async (quizId: string) => {
  await requireQuizOwner(quizId);

  const pictures = await db.select({ image: questions.image }).from(questions).where(eq(questions.quizId, quizId));

  await db.delete(quizzes).where(eq(quizzes.id, quizId));
  await releaseImages(pictures.map(({ image }) => image));
};

const touchQuiz = (tx: Pick<typeof db, 'update'>, quizId: string) =>
  tx.update(quizzes).set({ updatedAt: new Date() }).where(eq(quizzes.id, quizId));

export const createQuestion = async (quizId: string, type: 'abcd' | 'video') => {
  const quiz = await requireQuizOwner(quizId);

  await assertNoRunningGame(quizId);

  return db.transaction(async (tx) => {
    const [{ total }] = await tx
      .select({ total: sql<number>`count(*)::int` })
      .from(questions)
      .where(eq(questions.quizId, quizId));
    const [question] = await tx
      .insert(questions)
      .values({ quizId, position: total, type, correctAnswerIndex: 0 })
      .returning({ id: questions.id });

    await tx
      .insert(questionTranslations)
      .values(quiz.languages.map((language) => ({ questionId: question.id, language, ...emptyTranslation() })));
    await touchQuiz(tx, quizId);

    return question;
  });
};

export const duplicateQuestion = async (questionId: string) => {
  const source = await requireQuestionOwner(questionId);

  await assertNoRunningGame(source.quizId);

  const translations = await db.query.questionTranslations.findMany({
    where: eq(questionTranslations.questionId, questionId),
  });

  return db.transaction(async (tx) => {
    await tx
      .update(questions)
      .set({ position: sql`${questions.position} + 1` })
      .where(and(eq(questions.quizId, source.quizId), gt(questions.position, source.position)));

    const [copy] = await tx
      .insert(questions)
      .values({
        quizId: source.quizId,
        position: source.position + 1,
        type: source.type,
        durationSeconds: source.durationSeconds,
        correctAnswerIndex: source.correctAnswerIndex,
        media: source.media,
        image: source.image,
      })
      .returning({ id: questions.id });

    if (translations.length > 0) {
      await tx
        .insert(questionTranslations)
        .values(translations.map(({ language, text, answers }) => ({ questionId: copy.id, language, text, answers })));
    }

    await touchQuiz(tx, source.quizId);

    return copy;
  });
};

export const updateQuestion = async (questionId: string, input: UpdateQuestionPayload) => {
  const question = await requireQuestionOwner(questionId);
  const languages = question.quiz.languages;
  // Only ABCD questions show a picture; a video question has its clips.
  const image = input.type === 'abcd' ? input.image : null;
  const imageChanged = (image?.url ?? null) !== (question.image?.url ?? null);

  if (image && imageChanged) assertOwnImageUpload(question.quiz.ownerId, image);

  await db.transaction(async (tx) => {
    await tx
      .update(questions)
      .set({
        type: input.type,
        durationSeconds: input.durationSeconds,
        correctAnswerIndex: input.correctAnswerIndex,
        // An ABCD question has no clips; switching back to video starts from scratch.
        media: input.type === 'video' ? input.media : null,
        image,
      })
      .where(eq(questions.id, questionId));

    for (const language of languages) {
      const translation = input.translations[language];

      if (!translation) continue;

      await tx
        .insert(questionTranslations)
        .values({ questionId, language, text: translation.text, answers: translation.answers })
        .onConflictDoUpdate({
          target: [questionTranslations.questionId, questionTranslations.language],
          set: { text: translation.text, answers: translation.answers },
        });
    }

    await touchQuiz(tx, question.quizId);
  });

  if (imageChanged) await releaseImages([question.image]);
};

export const deleteQuestion = async (questionId: string) => {
  const question = await requireQuestionOwner(questionId);

  await assertNoRunningGame(question.quizId);
  await db.transaction(async (tx) => {
    await tx.delete(questions).where(eq(questions.id, questionId));
    await tx
      .update(questions)
      .set({ position: sql`${questions.position} - 1` })
      .where(and(eq(questions.quizId, question.quizId), gt(questions.position, question.position)));
    await touchQuiz(tx, question.quizId);
  });
  await releaseImages([question.image]);
};

/** Sets the order of all questions of a quiz; `questionIds` must list each of them exactly once. */
export const reorderQuestions = async (quizId: string, questionIds: string[]) => {
  await requireQuizOwner(quizId);
  await assertNoRunningGame(quizId);

  const current = await db.select({ id: questions.id }).from(questions).where(eq(questions.quizId, quizId));
  const known = new Set(current.map(({ id }) => id));

  if (
    questionIds.length !== known.size ||
    new Set(questionIds).size !== known.size ||
    !questionIds.every((id) => known.has(id))
  ) {
    throw new HttpError(422, 'The new order must list every question of this quiz once.');
  }

  await db.transaction(async (tx) => {
    for (const [position, id] of questionIds.entries()) {
      await tx.update(questions).set({ position }).where(eq(questions.id, id));
    }

    await touchQuiz(tx, quizId);
  });
};
