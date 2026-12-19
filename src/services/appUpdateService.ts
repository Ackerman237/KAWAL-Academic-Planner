import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Device from 'expo-device';
import { BRAND } from '../config/brand.ts';
import { APP_VERSION } from '../config/appVersion.ts';
import { appStorage } from '../data/storage/appStorage.ts';
import {
  isNewerVersion,
  latestReleaseApiUrl,
  parseLatestRelease,
  pickApkAsset,
  shouldRunAutoCheck,
  type UpdateInfo,
} from '../domain/appUpdate.ts';

const LAST_CHECK_KEY = 'update.lastCheckAt';
const IGNORED_TAG_KEY = 'update.ignoredTag';
const CHECK_TIMEOUT_MS = 8000;
const APK_MIME = 'application/vnd.android.package-archive';
/** FLAG_GRANT_READ_URI_PERMISSION: pemasang sistem boleh membaca berkas lewat content://. */
const GRANT_READ_URI = 1;

export type CheckResult =
  | { status: 'available'; info: UpdateInfo }
  | { status: 'upToDate' }
  | { status: 'skipped' }
  | { status: 'offline' }
  | { status: 'error' };

/**
 * Cek rilis terbaru di GitHub. Tanpa internet (atau gagal), hasilnya diam-diam 'offline'/'error'
 * dan tidak melempar apa pun, jadi app tetap berjalan normal sebagai app offline.
 * `manual` (tombol "Periksa pembaruan") melewati jeda harian dan pilihan "Jangan tampilkan lagi".
 */
export async function checkForUpdate(opts: { manual: boolean }): Promise<CheckResult> {
  if (Platform.OS !== 'android') return { status: 'skipped' };

  const now = Date.now();
  if (!opts.manual) {
    const last = Number(appStorage.getString(LAST_CHECK_KEY));
    if (!shouldRunAutoCheck(Number.isFinite(last) && last > 0 ? last : null, now)) {
      return { status: 'skipped' };
    }
  }

  const url = latestReleaseApiUrl(BRAND.repoUrl);
  if (!url) return { status: 'error' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
  } catch {
    return { status: 'offline' };
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) return { status: 'error' };

  let info: UpdateInfo | null;
  try {
    info = parseLatestRelease(await res.json(), BRAND.repoUrl);
  } catch {
    return { status: 'error' };
  }
  if (!info) return { status: 'error' };

  // Hanya dicatat setelah GitHub benar-benar menjawab, supaya HP yang sedang offline mencoba lagi nanti.
  appStorage.setString(LAST_CHECK_KEY, String(now));

  if (!isNewerVersion(info.version, APP_VERSION)) return { status: 'upToDate' };
  if (!opts.manual && appStorage.getString(IGNORED_TAG_KEY) === info.tag) return { status: 'skipped' };
  return { status: 'available', info };
}

/** Apakah pengguna sudah memilih "jangan tampilkan lagi" untuk tag ini. */
export function isUpdateIgnored(tag: string): boolean {
  return appStorage.getString(IGNORED_TAG_KEY) === tag;
}

/** Ingat bahwa pengguna tidak mau diingatkan lagi tentang versi ini (versi berikutnya tetap muncul). */
export function ignoreUpdate(tag: string): void {
  appStorage.setString(IGNORED_TAG_KEY, tag);
}

export type InstallErrorCode = 'noApk' | 'network' | 'incomplete' | 'installer' | 'unsupported';

export type DownloadOutcome =
  | { status: 'launched' }
  | { status: 'cancelled' }
  | { status: 'error'; code: InstallErrorCode };

export interface ApkDownload {
  promise: Promise<DownloadOutcome>;
  cancel: () => Promise<void>;
}

function updateDir(): string {
  return `${FileSystem.cacheDirectory}update/`;
}

/** Hapus APK sisa unduhan sebelumnya (dipanggil saat app dibuka). */
export async function cleanupDownloadedApk(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await FileSystem.deleteAsync(updateDir(), { idempotent: true }).catch(() => undefined);
}

/**
 * Mengunduh APK dari rilis GitHub ke cache lalu membuka pemasang bawaan Android.
 * Android sendiri menolak pemasangan bila tanda tangan APK berbeda dari app yang terpasang.
 */
export function startApkDownload(info: UpdateInfo, onProgress: (fraction: number) => void): ApkDownload {
  let cancelled = false;
  let active: FileSystem.DownloadResumable | null = null;

  const run = async (): Promise<DownloadOutcome> => {
    if (Platform.OS !== 'android') return { status: 'error', code: 'unsupported' };
    const asset = pickApkAsset(info.apks, Device.supportedCpuArchitectures ?? []);
    if (!asset) return { status: 'error', code: 'noApk' };

    const dir = updateDir();
    const target = `${dir}kawal-${info.version}.apk`;
    try {
      await FileSystem.deleteAsync(dir, { idempotent: true });
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    } catch {
      return { status: 'error', code: 'incomplete' };
    }

    active = FileSystem.createDownloadResumable(asset.url, target, {}, (p) => {
      const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : asset.sizeBytes;
      if (total > 0) onProgress(Math.min(1, Math.max(0, p.totalBytesWritten / total)));
    });

    let status: number | undefined;
    try {
      const res = await active.downloadAsync();
      status = res?.status;
    } catch {
      return cancelled ? { status: 'cancelled' } : { status: 'error', code: 'network' };
    }
    if (cancelled) return { status: 'cancelled' };
    if (status !== 200) return { status: 'error', code: 'network' };

    try {
      const file = await FileSystem.getInfoAsync(target);
      if (!file.exists || (asset.sizeBytes > 0 && file.size !== asset.sizeBytes)) {
        return { status: 'error', code: 'incomplete' };
      }
      onProgress(1);
      const contentUri = await FileSystem.getContentUriAsync(target);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        type: APK_MIME,
        flags: GRANT_READ_URI,
      });
      return { status: 'launched' };
    } catch {
      return { status: 'error', code: 'installer' };
    }
  };

  return {
    promise: run(),
    cancel: async () => {
      cancelled = true;
      await active?.pauseAsync().catch(() => undefined);
    },
  };
}
