import { NextRequest, NextResponse } from 'next/server';

import { HttpError } from '@/lib/api/server';
import { env } from '@/lib/env';
import { connectSpotify, readState } from '@/lib/media/spotify';

/**
 * Where Spotify sends the user back after they allowed (or refused) the app. The `state` says which account connected
 * (see `readState`); the user always lands on the settings page of the app's own URL with the outcome.
 */
export const GET = async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const back = (outcome: string) =>
    NextResponse.redirect(new URL(`/dashboard/settings?spotify=${outcome}`, env.BETTER_AUTH_URL));
  const code = params.get('code');
  const state = params.get('state');

  if (params.get('error') === 'access_denied') return back('denied');
  if (!code || !state) return back('error');

  try {
    await connectSpotify(readState(state), code);
  } catch (error) {
    if (!(error instanceof HttpError)) console.error('Spotify connect failed', error);

    return back(error instanceof HttpError && error.status === 400 ? 'expired' : 'error');
  }

  return back('connected');
};
