/** UI languages we have message files for (`messages/<locale>.json`). Quiz content can be in any language. */
export const locales = ['en', 'nl', 'zh'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

/** Set when a player joins (to the team's language) so the whole UI follows it. */
export const LOCALE_COOKIE = 'QUIZ_LOCALE';

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && (locales as readonly string[]).includes(value);

const languageLabels: Record<string, string> = {
  en: '🇬🇧 English',
  nl: '🇳🇱 Nederlands',
  zh: '🇨🇳 中文',
  de: '🇩🇪 Deutsch',
  fr: '🇫🇷 Français',
  es: '🇪🇸 Español',
  it: '🇮🇹 Italiano',
  pt: '🇵🇹 Português',
  pl: '🇵🇱 Polski',
  tr: '🇹🇷 Türkçe',
  ja: '🇯🇵 日本語',
  ko: '🇰🇷 한국어',
};

/** Content languages offered in the quiz editor; any other code can be typed in. */
export const commonLanguages = Object.keys(languageLabels);

/** Label for a quiz content language, in that language itself. */
export const languageLabel = (code: string) => languageLabels[code] ?? code.toUpperCase();

/** Remembers the UI language for a year; read by `src/i18n/request.ts` on the next server render. */
export const saveLocale = (language: string) => {
  const locale = isLocale(language) ? language : defaultLocale;

  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
};
