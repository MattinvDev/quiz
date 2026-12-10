import 'server-only';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { HttpError } from '@/lib/api/server';

const isPrivateAddress = (address: string) => {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();

    if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.slice(7));

    return lower === '::1' || lower === '::' || /^f[cd]/.test(lower) || lower.startsWith('fe80');
  }

  const [a, b] = address.split('.').map(Number);

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
};

/**
 * Checks a server URL a user entered before the server fetches from it: https only and no private or loopback
 * addresses, so nobody can make our server call internal services. In development, http and local addresses are
 * allowed (a Jellyfin on your own network). Returns the normalised origin + path without a trailing slash.
 */
export const assertAllowedServerUrl = async (raw: string) => {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    throw new HttpError(422, 'Not a valid URL.');
  }

  const isDevelopment = process.env.NODE_ENV !== 'production';

  if (url.protocol !== 'https:' && !(isDevelopment && url.protocol === 'http:')) {
    throw new HttpError(422, 'The server URL must start with https://.');
  }

  if (url.username || url.password) throw new HttpError(422, 'Leave credentials out of the URL.');

  if (!isDevelopment) {
    const addresses = await lookup(url.hostname, { all: true }).catch(() => []);

    if (addresses.length === 0) throw new HttpError(422, 'This server name does not resolve.');
    if (addresses.some(({ address }) => isPrivateAddress(address))) {
      throw new HttpError(422, 'Private and local network addresses are not allowed.');
    }
  }

  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
};
