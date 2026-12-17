/**
 * Konfigurasi cadangan Google Drive.
 * Cadangan disimpan di folder tersembunyi aplikasi (scope drive.appdata) lewat REST Drive v3.
 * Web Client ID dibaca dari .env (GOOGLE_WEB_CLIENT_ID) oleh app.config.ts; nilainya tidak ada di kode.
 */
export interface DriveConfig {
  /** Aturan retensi Master Plan §9.2: maksimal versi cadangan tersimpan. */
  maxVersions: number;
  /** Timeout permintaan HTTP (ms). */
  requestTimeoutMs: number;
}

export const DRIVE_CONFIG: DriveConfig = {
  maxVersions: 3,
  requestTimeoutMs: 30_000,
};
