/** UI languages we have message files for (`messages/<locale>.json`). Quiz content can be in any language. */
export const locales = ['en', 'nl', 'zh'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

/** Set when a player joins (to the team's language) so the whole UI follows it. */
export const LOCALE_COOKIE = 'QUIZ_LOCALE';

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && (locales as readonly string[]).includes(value);

const languages: Record<string, { flag: string; name: string }> = {
  en: { flag: '🇬🇧', name: 'English' },
  nl: { flag: '🇳🇱', name: 'Nederlands' },
  zh: { flag: '🇨🇳', name: '中文' },
  de: { flag: '🇩🇪', name: 'Deutsch' },
  fr: { flag: '🇫🇷', name: 'Français' },
  es: { flag: '🇪🇸', name: 'Español' },
  it: { flag: '🇮🇹', name: 'Italiano' },
  pt: { flag: '🇵🇹', name: 'Português' },
  pl: { flag: '🇵🇱', name: 'Polski' },
  tr: { flag: '🇹🇷', name: 'Türkçe' },
  ja: { flag: '🇯🇵', name: '日本語' },
  ko: { flag: '🇰🇷', name: '한국어' },
};

/** Content languages offered in the quiz editor; any other code can be typed in. */
export const commonLanguages = Object.keys(languages);

/** Flag and name of a quiz content language, the name in that language itself. */
export const languageParts = (code: string) => languages[code] ?? { flag: '🌐', name: code.toUpperCase() };

/** `🇬🇧 English`: flag and name in one label. */
export const languageLabel = (code: string) => {
  const { flag, name } = languageParts(code);

  return `${flag} ${name}`;
};

/** Remembers the UI language for a year; read by `src/i18n/request.ts` on the next server render. */
export const saveLocale = (language: string) => {
  const locale = isLocale(language) ? language : defaultLocale;

  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
};
