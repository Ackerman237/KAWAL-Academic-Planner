import { BRAND } from '../config/brand.ts';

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

// In-Memory state untuk lingkungan test runner & local dev
let inMemoryAccount: DriveAccountInfo = {
  isConnected: true,
  email: 'raditya.pratama@gmail.com',
  connectedAt: 1794877200000,
};

let inMemoryFiles: DriveBackupFileItem[] = [
  {
    id: 'drive-file-1',
    name: `${BRAND.appSlug}-backup-20261114-1830${BRAND.backupExtension}`,
    sizeBytes: 46200,
    createdTime: '2026-11-14T18:30:00.000Z',
  },
];

/**
 * Mengambil status akun Google Drive yang terhubung.
 */
export function getDriveAccountInfo(): DriveAccountInfo {
  return inMemoryAccount;
}

/**
 * Menghubungkan akun Google Drive (Simulasi OAuth / REST).
 */
export async function connectGoogleDrive(email: string = 'mahasiswa@kampus.ac.id'): Promise<DriveAccountInfo> {
  inMemoryAccount = {
    isConnected: true,
    email,
    connectedAt: Date.now(),
  };
  return inMemoryAccount;
}

/**
 * Memutuskan akun Google Drive.
 */
export async function disconnectGoogleDrive(): Promise<void> {
  inMemoryAccount = {
    isConnected: false,
    email: undefined,
    connectedAt: undefined,
  };
}

/**
 * Mendapatkan daftar file backup di folder Google Drive.
 */
export async function listDriveBackups(): Promise<DriveBackupFileItem[]> {
  if (!inMemoryAccount.isConnected) {
    throw new Error('Akun Google Drive belum terhubung.');
  }
  return [...inMemoryFiles].sort((a, b) => b.createdTime.localeCompare(a.createdTime));
}

/**
 * Unggah file backup ke folder Google Drive (Master Plan §9.2).
 * Mempertahankan maksimal 3 versi cadangan terbaru dan memangkas yang lebih lama.
 */
export async function uploadBackupToDrive(
  content: string,
  filename?: string
): Promise<{ fileId: string; totalBackups: number }> {
  if (!inMemoryAccount.isConnected) {
    throw new Error('Akun Google Drive belum terhubung.');
  }

  const now = new Date();
  const timestampStr = now.toISOString().replace(/[-:T.]/g, '').slice(0, 12);
  const targetName = filename ?? `${BRAND.appSlug}-backup-${timestampStr}${BRAND.backupExtension}`;
  const sizeBytes = new TextEncoder().encode(content).length;

  const newFile: DriveBackupFileItem = {
    id: `drive-${Date.now()}`,
    name: targetName,
    sizeBytes,
    createdTime: now.toISOString(),
  };

  // Simpan berkas baru di urutan teratas
  inMemoryFiles = [newFile, ...inMemoryFiles];

  // Aturan Master Plan §9.2: Simpan maksimal 3 versi terakhir
  if (inMemoryFiles.length > 3) {
    inMemoryFiles = inMemoryFiles.slice(0, 3);
  }

  return {
    fileId: newFile.id,
    totalBackups: inMemoryFiles.length,
  };
}
