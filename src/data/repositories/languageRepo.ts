import type { SupportedLanguage } from '../../domain/language.ts';
import { DEFAULT_LANGUAGE } from '../../domain/language.ts';
import { appStorage } from '../storage/appStorage.ts';

const LANGUAGE_PREF_KEY = 'app_language_preference_v1';
const VALID_LANGUAGES: SupportedLanguage[] = ['id', 'en'];

/**
 * Mengambil preferensi bahasa aktif pengguna yang tersimpan.
 */
export function getLanguagePreference(): SupportedLanguage {
  const raw = appStorage.getString(LANGUAGE_PREF_KEY);
  return VALID_LANGUAGES.includes(raw as SupportedLanguage)
    ? (raw as SupportedLanguage)
    : DEFAULT_LANGUAGE;
}

/**
 * Menyimpan preferensi bahasa aktif pengguna.
 */
export function setLanguagePreference(lang: SupportedLanguage): void {
  appStorage.setString(LANGUAGE_PREF_KEY, lang);
}
