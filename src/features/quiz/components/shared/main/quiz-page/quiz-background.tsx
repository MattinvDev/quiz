'use client';

import { createContext, useContext } from 'react';

import type { QuizBackground } from '@/types/quiz-backgrounds';

const QuizBackgroundContext = createContext<QuizBackground | undefined>(undefined);

/** The background colour the quiz pages below it use; the screen providers set it from the game. */
export const QuizBackgroundProvider = QuizBackgroundContext.Provider;

export const useQuizBackground = () => useContext(QuizBackgroundContext);
