import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { env } from '@/lib/env';

// AES-256-GCM; stored as `v1.<iv>.<auth tag>.<ciphertext>` (base64url). Changing SECRETS_ENCRYPTION_KEY makes stored
// secrets unreadable: users then have to enter them again.
const key = () => Buffer.from(env.SECRETS_ENCRYPTION_KEY, 'base64');

export const encryptSecret = (plain: string) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ciphertext = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);

  return ['v1', iv, cipher.getAuthTag(), ciphertext]
    .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
    .join('.');
};

export const decryptSecret = (stored: string) => {
  const [version, iv, tag, ciphertext] = stored.split('.');

  if (version !== 'v1' || !iv || !tag || !ciphertext) throw new Error('Unknown secret format.');

  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));

  decipher.setAuthTag(Buffer.from(tag, 'base64url'));

  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8');
};
