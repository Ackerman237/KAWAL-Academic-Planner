import { BRAND } from './brand.ts';

/**
 * Konfigurasi layanan backup Google Drive (REST).
 *
 * ISI BAGIAN INI SAJA saat API backup sudah siap:
 * - `apiBaseUrl`: base URL backend backup (mis. 'https://api.example.com/drive').
 *   Jika kosong, layanan otomatis memakai penyimpanan lokal MMKV sebagai fallback.
 *
 * Kontrak endpoint yang diharapkan driveService.ts:
 *   GET    {apiBaseUrl}/status                → { isConnected: boolean, email?: string }
 *   GET    {apiBaseUrl}/files                 → DriveBackupFileItem[]
 *   POST   {apiBaseUrl}/files                 body { name, content } → { id }
 *   GET    {apiBaseUrl}/files/{id}/content    → raw text JSON backup
 *   DELETE {apiBaseUrl}/files/{id}            → 2xx
 */
export interface DriveApiConfig {
  /** Base URL API backup. Kosong = fallback penyimpanan lokal (MMKV). */
  apiBaseUrl: string;
  /** Nama folder cadangan di Google Drive (dipakai backend). */
  folderName: string;
  /** MIME type berkas cadangan. */
  backupMimeType: string;
  /** Aturan retensi Master Plan §9.2: maksimal versi cadangan tersimpan. */
  maxVersions: number;
  /** Timeout permintaan HTTP (ms). */
  requestTimeoutMs: number;
}

export const DRIVE_CONFIG: DriveApiConfig = {
  apiBaseUrl: '',
  folderName: BRAND.backupDirName,
  backupMimeType: 'application/json',
  maxVersions: 3,
  requestTimeoutMs: 30_000,
};
