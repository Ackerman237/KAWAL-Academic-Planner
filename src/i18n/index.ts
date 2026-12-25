import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../domain/language.ts';
import { id } from './locales/id.ts';
import { en } from './locales/en.ts';
import { getLanguagePreference, setLanguagePreference } from '../data/repositories/languageRepo.ts';

export const resources = {
  id: { translation: id },
  en: { translation: en },
} as const;

function cloneBundle<T>(bundle: T): T {
  return JSON.parse(JSON.stringify(bundle)) as T;
}

export function initI18n(initialLang: SupportedLanguage = getLanguagePreference()): void {
  if (i18n.isInitialized) {
    (Object.keys(resources) as Array<keyof typeof resources>).forEach((lng) => {
      i18n.store.data[lng] = { translation: cloneBundle(resources[lng].translation) };
    });
  } else {
    i18n.use(initReactI18next).init({
      compatibilityJSON: 'v4',
      resources: {
        id: { translation: cloneBundle(resources.id.translation) },
        en: { translation: cloneBundle(resources.en.translation) },
      },
      lng: initialLang,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: {
        escapeValue: false,
      },
    });
  }
}

initI18n();

export function changeAppLanguage(lang: SupportedLanguage): void {
  setLanguagePreference(lang);
  if (i18n.isInitialized) {
    i18n.changeLanguage(lang);
  }
}

export function getLocaleTag(): string {
  return i18n.language === 'en' ? 'en-US' : 'id-ID';
}

export default i18n;
