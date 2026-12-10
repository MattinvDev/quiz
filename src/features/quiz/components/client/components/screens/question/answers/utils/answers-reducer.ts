export type FunFact = {
  key: string;
  values?: Record<string, string | number>;
};

export type AnswersState = {
  selectedAnswer?: number;
  answerSent: boolean;
  didCountdownComplete: boolean;
  didAssistedSubmit: boolean;
  /** `undefined` = not yet decided, `null` = decided that there is no fun fact to show. */
  funFact?: FunFact | null;
};

export type AnswersAction =
  | { type: 'reset-question' }
  | { type: 'select-answer'; payload: number }
  | { type: 'mark-answer-sent'; payload?: { assisted?: boolean } }
  | { type: 'mark-countdown-complete' }
  | { type: 'set-fun-fact'; payload: FunFact | null };

export const initialAnswersState: AnswersState = {
  selectedAnswer: undefined,
  answerSent: false,
  didCountdownComplete: false,
  didAssistedSubmit: false,
  funFact: undefined,
};

export const answersReducer = (state: AnswersState, action: AnswersAction): AnswersState => {
  switch (action.type) {
    case 'reset-question':
      return initialAnswersState;
    case 'select-answer':
      return {
        ...state,
        selectedAnswer: action.payload,
      };
    case 'mark-answer-sent':
      return {
        ...state,
        answerSent: true,
        didAssistedSubmit: action.payload?.assisted ?? false,
      };
    case 'mark-countdown-complete':
      return {
        ...state,
        didCountdownComplete: true,
      };
    case 'set-fun-fact':
      return {
        ...state,
        funFact: action.payload,
      };
    default:
      return state;
  }
};
