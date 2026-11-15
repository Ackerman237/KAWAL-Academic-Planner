/**
 * Konfigurasi identitas merek terpusat.
 * Seluruh identifier, nama tampilan aplikasi, skema URL, dan nama folder backup
 * merujuk ke token placeholder di sini sampai nama final ditentukan oleh pemilik proyek.
 */
export const BRAND = {
  appName: '{{APP_NAME}}',
  appSlug: '{{app_slug}}',
  appId: 'com.anonymous.{{app_slug}}',
  urlScheme: '{{app_slug}}',
  backupDirName: '{{APP_NAME}} Backup',
  backupExtension: '.kbk',
  backupMagicHeader: 'APP_BACKUP_V1',
} as const;

export type BrandConfig = typeof BRAND;
