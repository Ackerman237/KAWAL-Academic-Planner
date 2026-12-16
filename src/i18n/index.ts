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

export function initI18n(initialLang: SupportedLanguage = getLanguagePreference()): void {
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      compatibilityJSON: 'v4',
      resources,
      lng: initialLang,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: {
        escapeValue: false,
      },
    });
  }
}

// Inisialisasi awal
initI18n();

/**
 * Mengganti bahasa aplikasi dan menyimpan preferensi.
 */
export function changeAppLanguage(lang: SupportedLanguage): void {
  setLanguagePreference(lang);
  if (i18n.isInitialized) {
    i18n.changeLanguage(lang);
  }
}

/** Tag lokal untuk Intl/toLocale*String sesuai bahasa aktif. */
export function getLocaleTag(): string {
  return i18n.language === 'en' ? 'en-US' : 'id-ID';
}

export default i18n;
