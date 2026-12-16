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

/** Salinan kamus agar i18next tidak memegang (dan mengubah) objek sumber. */
function cloneBundle<T>(bundle: T): T {
  return JSON.parse(JSON.stringify(bundle)) as T;
}

export function initI18n(initialLang: SupportedLanguage = getLanguagePreference()): void {
  if (i18n.isInitialized) {
    // Fast Refresh / reload modul: kamus baru harus masuk ke instance yang sudah berjalan,
    // kalau tidak kunci baru tampil mentah (mis. "tabs.home").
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
