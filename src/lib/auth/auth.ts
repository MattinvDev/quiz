import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { after } from 'next/server';

import { db } from '@/db';
import * as schema from '@/db/schema';
import { env } from '@/lib/env';
import { sendMail } from '@/lib/mail/mail';
import { resetPasswordEmail } from '@/lib/mail/reset-password-email';

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const mail = await resetPasswordEmail({ name: user.name, url });
      // Sent after the response, so answering takes as long whether the address has an account or not.
      after(() => sendMail({ to: user.email, ...mail }));
    },
  },
  rateLimit: { enabled: true },
  // Must stay last: lets server actions set the session cookie.
  plugins: [nextCookies()],
});
