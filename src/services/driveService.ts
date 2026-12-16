import { BRAND } from '../config/brand.ts';
import i18n from '../i18n/index.ts';
import { DRIVE_CONFIG, type DriveApiConfig } from '../config/driveConfig.ts';
import { appStorage } from '../data/storage/appStorage.ts';

export interface DriveAccountInfo {
  isConnected: boolean;
  email?: string;
  connectedAt?: number;
}

export interface DriveBackupFileItem {
  id: string;
  name: string;
  sizeBytes: number;
  createdTime: string;
}

// ponytail: OAuth/REST Google Drive asli butuh kredensial Google Cloud.
// Jalur lokal MMKV dipakai selama DRIVE_CONFIG.apiBaseUrl kosong; jalur fetch
// di bawah sudah siap — tinggal isi apiBaseUrl (dan adaptasi kontrak endpoint
// di src/config/driveConfig.ts) tanpa mengubah pemanggil di layar.
const DRIVE_FILES_KEY = 'drive_backup_files';

let account: DriveAccountInfo = {
  isConnected: true,
  email: 'raditya.pratama@gmail.com',
  connectedAt: 1794877200000,
};

function readStoredFiles(): DriveBackupFileItem[] {
  const raw = appStorage.getString(DRIVE_FILES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as DriveBackupFileItem[];
  } catch {
    return [];
  }
}

function writeStoredFiles(files: DriveBackupFileItem[]): void {
  appStorage.setString(DRIVE_FILES_KEY, JSON.stringify(files));
}

function contentKey(fileId: string): string {
  return `drive_backup_content_${fileId}`;
}

function isApiMode(): boolean {
  return DRIVE_CONFIG.apiBaseUrl.length > 0;
}

/**
 * Helper fetch dengan timeout. Melempar Error ber-pesan Indonesia
 * agar konsisten dengan dialog layar backup.
 */
async function apiRequest(
  config: DriveApiConfig,
  path: string,
  init?: RequestInit & { body?: string }
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs);
  try {
    const res = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': config.backupMimeType,
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      throw new Error(`Drive API ${res.status}: ${res.statusText}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mengambil status akun Google Drive yang terhubung.
 */
export function getDriveAccountInfo(): DriveAccountInfo {
  return account;
}

/**
 * Menghubungkan akun Google Drive.
 * ponytail: status koneksi lokal; OAuth asli ditangani backend saat apiBaseUrl diisi.
 */
export async function connectGoogleDrive(email: string = 'mahasiswa@kampus.ac.id'): Promise<DriveAccountInfo> {
  if (isApiMode()) {
    try {
      const res = await apiRequest(DRIVE_CONFIG, '/status');
      const data = (await res.json()) as { isConnected?: boolean; email?: string };
      account = {
        isConnected: data.isConnected ?? true,
        email: data.email ?? email,
        connectedAt: Date.now(),
      };
      return account;
    } catch (err: any) {
      throw new Error(err?.message || i18n.t('driveMsg.connectFailed'));
    }
  }

  account = {
    isConnected: true,
    email,
    connectedAt: Date.now(),
  };
  return account;
}

/**
 * Memutuskan akun Google Drive.
 */
export async function disconnectGoogleDrive(): Promise<void> {
  account = {
    isConnected: false,
    email: undefined,
    connectedAt: undefined,
  };
}

/**
 * Mendapatkan daftar file backup di folder Google Drive.
 */
export async function listDriveBackups(): Promise<DriveBackupFileItem[]> {
  if (!account.isConnected) {
    throw new Error(i18n.t('driveMsg.notConnected'));
  }

  if (isApiMode()) {
    const res = await apiRequest(DRIVE_CONFIG, '/files');
    const files = (await res.json()) as DriveBackupFileItem[];
    return [...files].sort((a, b) => b.createdTime.localeCompare(a.createdTime));
  }

  return readStoredFiles().sort((a, b) => b.createdTime.localeCompare(a.createdTime));
}

/**
 * Mengambil isi berkas cadangan (REST saat apiBaseUrl diisi, lokal MMKV selain itu).
 */
export async function getDriveBackupContent(fileId: string): Promise<string | null> {
  if (isApiMode()) {
    const res = await apiRequest(DRIVE_CONFIG, `/files/${fileId}/content`);
    return await res.text();
  }
  return appStorage.getString(contentKey(fileId)) ?? null;
}

/**
 * Unggah file backup ke folder Google Drive (Master Plan §9.2).
 * Mempertahankan maksimal DRIVE_CONFIG.maxVersions versi cadangan terbaru.
 */
export async function uploadBackupToDrive(
  content: string,
  filename?: string
): Promise<{ fileId: string; totalBackups: number }> {
  if (!account.isConnected) {
    throw new Error(i18n.t('driveMsg.notConnected'));
  }

  const now = new Date();
  const timestampStr = now.toISOString().replace(/[-:T.]/g, '').slice(0, 12);
  const targetName = filename ?? `${BRAND.appSlug}-backup-${timestampStr}${BRAND.backupExtension}`;
  const sizeBytes = new TextEncoder().encode(content).length;

  if (isApiMode()) {
    const res = await apiRequest(DRIVE_CONFIG, '/files', {
      method: 'POST',
      body: JSON.stringify({ name: targetName, content }),
    });
    const { id } = (await res.json()) as { id: string };

    // Aturan retensi: pangkas versi di atas batas (abaikan bila endpoint DELETE tak tersedia)
    try {
      const filesRes = await apiRequest(DRIVE_CONFIG, '/files');
      const files = (await filesRes.json()) as DriveBackupFileItem[];
      const ordered = [...files].sort((a, b) => b.createdTime.localeCompare(a.createdTime));
      for (const dropped of ordered.slice(DRIVE_CONFIG.maxVersions)) {
        await apiRequest(DRIVE_CONFIG, `/files/${dropped.id}`, { method: 'DELETE' });
      }
      const total = Math.min(ordered.length + 1, DRIVE_CONFIG.maxVersions);
      return { fileId: id, totalBackups: total };
    } catch {
      return { fileId: id, totalBackups: DRIVE_CONFIG.maxVersions };
    }
  }

  const newFile: DriveBackupFileItem = {
    id: `drive-${Date.now()}`,
    name: targetName,
    sizeBytes,
    createdTime: now.toISOString(),
  };

  // Simpan berkas baru di urutan teratas
  const files = [newFile, ...readStoredFiles()];

  // Aturan Master Plan §9.2: simpan maksimal N versi terakhir
  if (files.length > DRIVE_CONFIG.maxVersions) {
    for (const dropped of files.slice(DRIVE_CONFIG.maxVersions)) {
      appStorage.delete(contentKey(dropped.id));
    }
    files.length = DRIVE_CONFIG.maxVersions;
  }
  writeStoredFiles(files);
  appStorage.setString(contentKey(newFile.id), content);

  return {
    fileId: newFile.id,
    totalBackups: files.length,
  };
}
