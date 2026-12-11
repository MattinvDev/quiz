import { z } from 'zod';

/** Server-only environment, validated once at startup so a missing variable fails loudly. */
export const env = z
  .object({
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    /** 32 random bytes, base64 (`openssl rand -base64 32`); encrypts stored API keys such as Jellyfin's. */
    SECRETS_ENCRYPTION_KEY: z.string().refine((value) => Buffer.from(value, 'base64').length === 32, {
      message: 'Must be 32 bytes, base64-encoded.',
    }),
    /** Vercel Blob store for song uploads (private access). Without it the music library only takes links and Jellyfin. */
    BLOB_READ_WRITE_TOKEN: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    /** Resend (resend.com) sends the password-reset emails. Without it, development prints them to the terminal. */
    RESEND_API_KEY: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    /** Sender of those emails; its domain must be verified in Resend. */
    MAIL_FROM: z.string().default('Quizzy Battles <noreply@martijnvarenhout.nl>'),
  })
  .parse(process.env);
