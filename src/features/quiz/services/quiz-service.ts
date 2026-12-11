import { isNotFoundError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/client';
import { gameMusicSchema } from '@/types/music';
import { endingSchema, teamChoicesSchema } from '@/types/plot-twists';
import {
  AnswerPost,
  AnswersGet,
  JoinGamePayload,
  UpdateSessionPayload,
  answerListSchema,
  answerSchema,
  clientSessionListSchema,
  clientSessionSchema,
  createdClientSessionSchema,
  okResponseSchema,
  questionListSchema,
  serverSessionSchema,
} from '@/types/quiz';

import { clientTokenHeaders, getClientToken, saveClientToken } from '../utils/client-token';

/** Live state of a game. */
export const getServerSession = (gameId: string) => apiRequest(`/api/games/${gameId}`, serverSessionSchema);

/** Host action; the API checks that the signed-in user owns the quiz. */
export const updateServerSession = ({ id, ...payload }: UpdateSessionPayload) =>
  apiRequest(`/api/games/${id}`, okResponseSchema, { method: 'PATCH', body: { id, ...payload } });

/** Questions of the game; `correctAnswerIndex` is `-1` unless the signed-in user owns the quiz. */
export const getQuestions = (gameId: string) => apiRequest(`/api/games/${gameId}/questions`, questionListSchema);

/** Songs the big screen plays per screen; owner only. */
export const getGameMusic = (gameId: string) => apiRequest(`/api/games/${gameId}/music`, gameMusicSchema);

/** All teams of a game with their scores; `[]` while nobody joined yet. */
export const getClientSessions = (gameId: string) => apiRequest(`/api/games/${gameId}/teams`, clientSessionListSchema);

/**
 * The team, or `null` when it does not exist (anymore) or when this browser has no token for it (it could not answer,
 * e.g. a link opened on another device).
 */
export const getClientSession = async (clientId: string) => {
  if (!getClientToken(clientId)) return null;

  try {
    return await apiRequest(`/api/teams/${clientId}`, clientSessionSchema);
  } catch (error) {
    if (isNotFoundError(error)) return null;

    throw error;
  }
};

/** Joins a game with its code and stores the team's secret token. Rejects with `NOT_FOUND` for an unknown code. */
export const joinGame = async (payload: JoinGamePayload) => {
  const created = await apiRequest('/api/games/join', createdClientSessionSchema, { method: 'POST', body: payload });

  saveClientToken(created.id, created.token);

  return created;
};

export const postAnswer = ({ serverSessionId, ...answer }: AnswerPost & { serverSessionId: string }) =>
  apiRequest(`/api/games/${serverSessionId}/answers`, answerSchema, {
    method: 'POST',
    body: answer,
    headers: clientTokenHeaders(answer.clientId),
  });

/** All answers to one question in a game; `[]` while nobody answered yet. */
export const getAnswers = ({ serverSessionId, questionId }: AnswersGet) =>
  apiRequest(`/api/games/${serverSessionId}/answers`, answerListSchema, { query: { question: questionId } });

/** The plot twists and the scores after them; the owner also gets results that are not revealed yet. */
export const getEnding = (gameId: string) => apiRequest(`/api/games/${gameId}/ending`, endingSchema);

/** The team's bet on the last question, while betting is open. */
export const postWager = ({ gameId, clientId, amount }: { gameId: string; clientId: string; amount: number }) =>
  apiRequest(`/api/games/${gameId}/wager`, okResponseSchema, {
    method: 'POST',
    body: { clientId, amount },
    headers: clientTokenHeaders(clientId),
  });

/** The team's vote in the sabotage twist, while it is open. */
export const postSabotageVote = ({
  gameId,
  clientId,
  targetId,
}: {
  gameId: string;
  clientId: string;
  targetId: string;
}) =>
  apiRequest(`/api/games/${gameId}/vote`, okResponseSchema, {
    method: 'POST',
    body: { clientId, targetId },
    headers: clientTokenHeaders(clientId),
  });

/** The team's own bet and vote. */
export const getTeamChoices = ({ gameId, clientId }: { gameId: string; clientId: string }) =>
  apiRequest(`/api/games/${gameId}/choices`, teamChoicesSchema, {
    query: { team: clientId },
    headers: clientTokenHeaders(clientId),
  });
