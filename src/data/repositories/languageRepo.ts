import type { SupportedLanguage } from '../../domain/language.ts';
import { DEFAULT_LANGUAGE } from '../../domain/language.ts';

let currentLanguage: SupportedLanguage = DEFAULT_LANGUAGE;

/**
 * Mengambil preferensi bahasa aktif pengguna.
 */
export function getLanguagePreference(): SupportedLanguage {
  return currentLanguage;
}

/**
 * Menyimpan preferensi bahasa aktif pengguna.
 */
export function setLanguagePreference(lang: SupportedLanguage): void {
  currentLanguage = lang;
}
