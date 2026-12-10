/**
 * Secret token of a quiz team, handed out once when joining. The API only accepts answers for a team with this token
 * in the `X-Quiz-Token` header, so it is kept per team id in localStorage (and in memory, for browsers that block
 * storage).
 */
const storageKey = (clientId: string) => `quiz-token:${clientId}`;
const memoryTokens = new Map<string, string>();

export const QUIZ_TOKEN_HEADER = 'X-Quiz-Token';

export const saveClientToken = (clientId: string, token: string) => {
  memoryTokens.set(clientId, token);

  try {
    window.localStorage.setItem(storageKey(clientId), token);
  } catch {
    // Storage blocked (e.g. private mode): the in-memory token works until the page reloads
  }
};

export const getClientToken = (clientId: string): string | null => {
  if (typeof window === 'undefined') return null;

  try {
    return memoryTokens.get(clientId) ?? window.localStorage.getItem(storageKey(clientId));
  } catch {
    return memoryTokens.get(clientId) ?? null;
  }
};

/** Request headers for a write of this team; empty when there is no token (the API then answers 403). */
export const clientTokenHeaders = (clientId: string): Record<string, string> => {
  const token = getClientToken(clientId);

  return token ? { [QUIZ_TOKEN_HEADER]: token } : {};
};
