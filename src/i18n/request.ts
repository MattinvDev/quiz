import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';

import { defaultLocale, isLocale, LOCALE_COOKIE, Locale } from './config';

/**
 * Dates show in this zone on server and client alike (the server runs in UTC on Vercel), so the HTML matches when it
 * hydrates. Per-user time zones can come later.
 */
const TIME_ZONE = 'Europe/Amsterdam';

/** The cookie wins (set when a player picks a language), then the browser's languages, then English. */
const resolveLocale = async (): Promise<Locale> => {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;

  if (isLocale(fromCookie)) return fromCookie;

  const accepted = (await headers()).get('accept-language') ?? '';
  const fromBrowser = accepted
    .split(',')
    .map((part) => part.split(';')[0].trim().slice(0, 2).toLowerCase())
    .find(isLocale);

  return fromBrowser ?? defaultLocale;
};

export default getRequestConfig(async () => {
  const locale = await resolveLocale();

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: TIME_ZONE,
    // One "now" per request, shared with the client, so relative times ("2 minutes ago") hydrate identically.
    now: new Date(),
  };
});
