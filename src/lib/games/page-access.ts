import 'server-only';
import { notFound, redirect } from 'next/navigation';

import { HttpError } from '@/lib/api/server';

import { requireGameOwner } from './games';

/**
 * For the host and big-screen pages: sends a signed-out visitor to sign in (and back), and answers 404 for a game that
 * does not exist or belongs to someone else (so ids can't be probed).
 */
export const requireOwnedGamePage = async (gameId: string, path: string) => {
  try {
    return await requireGameOwner(gameId);
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
    if (error instanceof HttpError) notFound();

    throw error;
  }
};
