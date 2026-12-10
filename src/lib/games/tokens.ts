import 'server-only';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const TEAM_TOKEN_HEADER = 'x-quiz-token';

export const createTeamToken = () => randomBytes(32).toString('hex');

export const hashTeamToken = (token: string) => createHash('sha256').update(token).digest('hex');

export const teamTokenMatches = (token: string | null, tokenHash: string) => {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;

  return timingSafeEqual(Buffer.from(hashTeamToken(token)), Buffer.from(tokenHash));
};

// No 0/O or 1/I/L, so a code read off a big screen can't be mistyped.
const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const createJoinCode = (length = 6) =>
  Array.from({ length }, () => JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)]).join('');
