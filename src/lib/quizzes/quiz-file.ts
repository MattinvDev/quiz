import 'server-only';
import { db } from '@/db';
import { questions, questionTranslations, quizzes } from '@/db/schema';
import { ANSWER_COUNT } from '@/types/editor';
import { QUIZ_FILE_VERSION, type QuizFile } from '@/types/quiz-file';

import { loadQuestions, requireQuizOwner, requireUserId } from './quizzes';

/** The quiz as a file, and how many uploaded pictures had to stay behind (only picture links come along). */
export const exportQuiz = async (quizId: string) => {
  const quiz = await requireQuizOwner(quizId);
  const rows = await loadQuestions(quizId);
  const file: QuizFile & { format: 'quiz'; version: typeof QUIZ_FILE_VERSION } = {
    format: 'quiz',
    version: QUIZ_FILE_VERSION,
    title: quiz.title,
    languages: quiz.languages,
    screenLayout: quiz.theme.screenLayout,
    background: quiz.theme.background,
    plotTwists: quiz.plotTwists,
    questions: rows.map((row) => ({
      type: row.type,
      durationSeconds: row.durationSeconds,
      correctAnswerIndex: row.correctAnswerIndex,
      translations: Object.fromEntries(
        row.translations.map(({ language, text, answers }) => [language, { text, answers }]),
      ),
      media: row.type === 'video' ? row.media : null,
      image: row.type === 'abcd' && row.image?.provider === 'url' ? { url: row.image.url } : null,
    })),
  };
  const leftOutPictures = rows.filter((row) => row.type === 'abcd' && row.image?.provider === 'upload').length;

  return { file, leftOutPictures };
};

/** Creates a new quiz for the signed-in user from a file; an import never changes an existing quiz. */
export const importQuiz = async (file: QuizFile) => {
  const ownerId = await requireUserId();
  const languages = [...new Set(file.languages)];
  const theme = {
    ...(file.screenLayout ? { screenLayout: file.screenLayout } : {}),
    ...(file.background ? { background: file.background } : {}),
  };

  return db.transaction(async (tx) => {
    const [quiz] = await tx
      .insert(quizzes)
      .values({ ownerId, title: file.title, languages, theme, plotTwists: file.plotTwists ?? {} })
      .returning({ id: quizzes.id });

    for (const [position, question] of file.questions.entries()) {
      const [row] = await tx
        .insert(questions)
        .values({
          quizId: quiz.id,
          position,
          type: question.type,
          durationSeconds: question.durationSeconds,
          correctAnswerIndex: question.correctAnswerIndex,
          media: question.type === 'video' ? (question.media ?? null) : null,
          image: question.type === 'abcd' && question.image ? { provider: 'url', url: question.image.url } : null,
        })
        .returning({ id: questions.id });
      const translations = languages.flatMap((language) => {
        const translation = question.translations[language];

        return translation
          ? [
              {
                questionId: row.id,
                language,
                text: translation.text,
                answers: Array.from({ length: ANSWER_COUNT }, (_, index) => translation.answers[index] ?? ''),
              },
            ]
          : [];
      });

      if (translations.length > 0) await tx.insert(questionTranslations).values(translations);
    }

    return quiz;
  });
};
