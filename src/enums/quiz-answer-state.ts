export enum QuizAnswerState {
  Default = 'default',
  ReadOnly = 'read-only',
  Selected = 'selected',
  Correct = 'correct',
  Wrong = 'wrong',
  TooLate = 'too-late',
}

export const quizAnswerStates = [
  QuizAnswerState.Default,
  QuizAnswerState.ReadOnly,
  QuizAnswerState.Selected,
  QuizAnswerState.Correct,
  QuizAnswerState.Wrong,
  QuizAnswerState.TooLate,
] as const;
