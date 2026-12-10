import 'server-only';
import { headers } from 'next/headers';

import { auth } from './auth';

/** The signed-in user's session, or `null`. */
export const getSession = async () => auth.api.getSession({ headers: await headers() });
