import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../domain/language.ts';
import { getLanguagePreference, setLanguagePreference } from '../data/repositories/languageRepo.ts';

export const resources = {
  id: {
    translation: {
      nav: {
        home: 'Home',
        calendar: 'Kalender',
        tasks: 'Tugas',
        courses: 'Mata Kuliah',
        settings: 'Pengaturan',
      },
      settings: {
        title: 'Pengaturan',
        performance: 'Mode Performa HP',
        appearance: 'Tampilan',
        language: 'Bahasa',
        notifications: 'Notifikasi & Alarm',
        semester: 'Semester',
        backup: 'Backup & Penyimpanan',
        about: 'Tentang',
      },
      actions: {
        save: 'Simpan',
        cancel: 'Batal',
        reset: 'Reset',
        back: 'Kembali',
        delete: 'Hapus',
        restore: 'Pulihkan',
      },
      priority: {
        low: 'Rendah',
        medium: 'Sedang',
        high: 'Tinggi',
      },
      status: {
        all: 'Semua',
        urgent: 'Mendesak',
        done: 'Selesai',
      },
    },
  },
  en: {
    translation: {
      nav: {
        home: 'Home',
        calendar: 'Calendar',
        tasks: 'Tasks',
        courses: 'Courses',
        settings: 'Settings',
      },
      settings: {
        title: 'Settings',
        performance: 'Device Performance',
        appearance: 'Appearance',
        language: 'Language',
        notifications: 'Notifications & Alarms',
        semester: 'Semester',
        backup: 'Backup & Storage',
        about: 'About',
      },
      actions: {
        save: 'Save',
        cancel: 'Cancel',
        reset: 'Reset',
        back: 'Back',
        delete: 'Delete',
        restore: 'Restore',
      },
      priority: {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
      },
      status: {
        all: 'All',
        urgent: 'Urgent',
        done: 'Done',
      },
    },
  },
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

export default i18n;
