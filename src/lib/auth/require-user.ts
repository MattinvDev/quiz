import 'server-only';
import { redirect } from 'next/navigation';

import { getSession } from './session';

/** The signed-in user for a dashboard page; sends anyone else to sign in (and back to `path` afterwards). */
export const requirePageUser = async (path: string) => {
  const session = await getSession();

  if (!session) redirect(`/sign-in?next=${encodeURIComponent(path)}`);

  return session.user;
};
