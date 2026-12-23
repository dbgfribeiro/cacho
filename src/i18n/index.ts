import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { readChoice, saveChoice } from '../state/device';
import { en } from './en';
import { pt } from './pt';

/** Each name is in its own language, so people can find theirs. */
export const languages = { pt: 'Português', en: 'English' } as const;
export type Language = keyof typeof languages;

const isLanguage = (value: unknown): value is Language => value === 'pt' || value === 'en';

/** What the person chose on this phone. Before that, Portuguese on a Portuguese phone and English on the rest. */
function startLanguage(): Language {
  const chosen = readChoice('language');
  if (isLanguage(chosen)) return chosen;
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

const markPage = (language: string) => {
  if (typeof document !== 'undefined') document.documentElement.lang = language === 'pt' ? 'pt-PT' : 'en';
};
i18n.on('languageChanged', markPage);

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, pt: { translation: pt } },
  lng: startLanguage(),
  fallbackLng: 'en',
  // Both languages come with the app, so there is nothing to wait for.
  initAsync: false,
  // React already escapes text.
  interpolation: { escapeValue: false },
});

export const currentLanguage = (): Language => (isLanguage(i18n.language) ? i18n.language : 'en');

export function chooseLanguage(language: Language) {
  saveChoice('language', language);
  void i18n.changeLanguage(language);
}

export { i18n };
