import { useSyncExternalStore } from 'react';
import { appStorage } from '../../data/storage/appStorage.ts';
import { isNewerVersion, type UpdateInfo } from '../../domain/appUpdate.ts';
import { APP_VERSION } from '../../config/appVersion.ts';

/**
 * Status "ada versi baru" yang dipakai bersama (popup, titik merah di Beranda, Pengaturan, Tentang).
 * Disimpan di penyimpanan supaya titiknya langsung ada saat app dibuka lagi tanpa menunggu internet.
 */
const KEY = 'update.availableInfo';

let cache: UpdateInfo | null | undefined;
const listeners = new Set<() => void>();

function load(): UpdateInfo | null {
  try {
    const raw = appStorage.getString(KEY);
    if (!raw) return null;
    const info = JSON.parse(raw) as UpdateInfo;
    // Setelah pengguna memperbarui app, info lama otomatis dianggap kedaluwarsa.
    return info && typeof info.version === 'string' && isNewerVersion(info.version, APP_VERSION) ? info : null;
  } catch {
    return null;
  }
}

export function getAvailableUpdate(): UpdateInfo | null {
  if (cache === undefined) cache = load();
  return cache;
}

function emit(): void {
  listeners.forEach((l) => l());
}

export function setAvailableUpdate(candidate: UpdateInfo | null): void {
  // Versi yang tidak lebih baru dari yang terpasang bukan pembaruan.
  const info = candidate && isNewerVersion(candidate.version, APP_VERSION) ? candidate : null;
  cache = info;
  if (info) appStorage.setString(KEY, JSON.stringify(info));
  else appStorage.delete(KEY);
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Info versi baru yang sudah diketahui (null bila belum ada); selalu sinkron di semua layar. */
export function useAvailableUpdate(): UpdateInfo | null {
  return useSyncExternalStore(subscribe, getAvailableUpdate, getAvailableUpdate);
}
