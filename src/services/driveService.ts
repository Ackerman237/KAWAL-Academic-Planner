import { BRAND } from '../config/brand.ts';
import i18n from '../i18n/index.ts';
import { DRIVE_CONFIG } from '../config/driveConfig.ts';
import { createDriveApi, DriveHttpError } from './drive/driveApi.ts';
import * as googleAuth from './drive/googleAuth.ts';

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

/** Sambungan ke Google Drive. Bisa diganti (mis. di tes) lewat setDriveBackend. */
export interface DriveBackend {
  signIn(): Promise<{ email: string } | null>;
  signInSilently(): Promise<{ email: string } | null>;
  signOut(): Promise<void>;
  list(): Promise<DriveBackupFileItem[]>;
  upload(name: string, bytes: Uint8Array): Promise<string>;
  download(fileId: string): Promise<Uint8Array>;
  remove(fileId: string): Promise<void>;
}

function createGoogleBackend(): DriveBackend {
  const api = createDriveApi({
    getToken: googleAuth.getAccessToken,
    onUnauthorized: googleAuth.invalidateAccessToken,
    timeoutMs: DRIVE_CONFIG.requestTimeoutMs,
  });
  return {
    signIn: googleAuth.signIn,
    signInSilently: googleAuth.signInSilently,
    signOut: googleAuth.signOut,
    list: api.list,
    upload: api.upload,
    download: api.download,
    remove: api.remove,
  };
}

let backend: DriveBackend | null = null;

function getBackend(): DriveBackend {
  if (!backend) backend = createGoogleBackend();
  return backend;
}

/** Mengganti sambungan Drive (untuk tes). Memberi null mengembalikan ke Google dan mengosongkan sesi. */
export function setDriveBackend(next: DriveBackend | null): void {
  backend = next;
  account = { isConnected: false };
}

let account: DriveAccountInfo = { isConnected: false };

/** Mengubah galat jaringan/HTTP menjadi pesan yang bisa dibaca pengguna. */
function toUserError(err: unknown): Error {
  if (err instanceof DriveHttpError) {
    if (err.status === 401) return new Error(i18n.t('driveMsg.sessionExpired'));
    if (err.status === 403) return new Error(i18n.t('driveMsg.accessDenied'));
    return new Error(i18n.t('driveMsg.serverError', { status: err.status }));
  }
  if (err instanceof Error && err.name === 'AbortError') return new Error(i18n.t('driveMsg.timeout'));
  if (err instanceof TypeError) return new Error(i18n.t('driveMsg.network'));
  return err instanceof Error ? err : new Error(i18n.t('driveMsg.systemError'));
}

function requireConnected(): void {
  if (!account.isConnected) {
    throw new Error(i18n.t('driveMsg.notConnected'));
  }
}

/** Status akun Google Drive yang terhubung. */
export function getDriveAccountInfo(): DriveAccountInfo {
  return account;
}

/** Memulihkan sesi login sebelumnya tanpa dialog (dipanggil saat layar backup dibuka). */
export async function restoreDriveSession(): Promise<DriveAccountInfo> {
  try {
    const user = await getBackend().signInSilently();
    account = user ? { isConnected: true, email: user.email, connectedAt: Date.now() } : { isConnected: false };
  } catch {
    account = { isConnected: false };
  }
  return account;
}

/**
 * Membuka dialog akun Google dan meminta izin folder aplikasi di Drive.
 * Bila pengguna membatalkan, akun tetap tidak terhubung (tanpa galat).
 */
export async function connectGoogleDrive(): Promise<DriveAccountInfo> {
  try {
    const user = await getBackend().signIn();
    account = user ? { isConnected: true, email: user.email, connectedAt: Date.now() } : { isConnected: false };
    return account;
  } catch (err) {
    if (googleAuth.isCancelError(err)) return account;
    if (err instanceof googleAuth.GoogleNotConfiguredError) throw new Error(i18n.t('driveMsg.notConfigured'));
    // Kode galat Google ikut ditampilkan agar penyebab (mis. DEVELOPER_ERROR = 10) mudah ditelusuri.
    const code = (err as { code?: string | number } | null)?.code;
    throw new Error(code !== undefined ? `${i18n.t('driveMsg.connectFailed')} (${code})` : i18n.t('driveMsg.connectFailed'));
  }
}

export async function disconnectGoogleDrive(): Promise<void> {
  try {
    await getBackend().signOut();
  } finally {
    account = { isConnected: false };
  }
}

/** Daftar cadangan di folder aplikasi, terbaru dulu. */
export async function listDriveBackups(): Promise<DriveBackupFileItem[]> {
  requireConnected();
  try {
    const files = await getBackend().list();
    return [...files].sort((a, b) => b.createdTime.localeCompare(a.createdTime));
  } catch (err) {
    throw toUserError(err);
  }
}

/** Isi berkas cadangan (byte `.kbk`). */
export async function getDriveBackupContent(fileId: string): Promise<Uint8Array | null> {
  requireConnected();
  try {
    return await getBackend().download(fileId);
  } catch (err) {
    throw toUserError(err);
  }
}

/**
 * Unggah byte cadangan (Master Plan §9.2) lalu pangkas versi di atas
 * DRIVE_CONFIG.maxVersions (versi terlama dihapus).
 */
export async function uploadBackupToDrive(
  bytes: Uint8Array,
  filename?: string
): Promise<{ fileId: string; totalBackups: number }> {
  requireConnected();

  const timestampStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 12);
  const targetName = filename ?? `${BRAND.appSlug}-backup-${timestampStr}${BRAND.backupExtension}`;

  try {
    const be = getBackend();
    const fileId = await be.upload(targetName, bytes);

    // Pemangkasan gagal tidak membatalkan unggahan yang sudah berhasil.
    let total = 1;
    try {
      const files = [...(await be.list())].sort((a, b) => b.createdTime.localeCompare(a.createdTime));
      for (const dropped of files.slice(DRIVE_CONFIG.maxVersions)) {
        await be.remove(dropped.id);
      }
      total = Math.min(files.length, DRIVE_CONFIG.maxVersions);
    } catch {
      total = DRIVE_CONFIG.maxVersions;
    }
    return { fileId, totalBackups: total };
  } catch (err) {
    throw toUserError(err);
  }
}
