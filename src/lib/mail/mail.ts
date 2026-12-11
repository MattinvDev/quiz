import { Resend } from 'resend';

import { env } from '@/lib/env';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : undefined;

export type Mail = { to: string; subject: string; text: string; html: string };

/**
 * Sends an email through Resend. Never throws: a failure is logged, because whoever triggered it (such as a password
 * reset request) must get the same answer either way. Without `RESEND_API_KEY`, development prints the email instead.
 */
export const sendMail = async (mail: Mail) => {
  if (!resend) {
    if (process.env.NODE_ENV === 'production')
      console.error(`[mail] RESEND_API_KEY is not set: "${mail.subject}" was not sent.`);
    else console.info(`[mail] To ${mail.to}: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }

  try {
    const { error } = await resend.emails.send({ from: env.MAIL_FROM, ...mail });

    if (error) console.error(`[mail] "${mail.subject}" was not sent: ${error.message}`);
  } catch (error) {
    console.error(`[mail] "${mail.subject}" was not sent:`, error);
  }
};
