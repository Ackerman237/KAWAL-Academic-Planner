import { useSyncExternalStore } from 'react';
import { appStorage } from '../../data/storage/appStorage.ts';
import { isNewerVersion, type UpdateInfo } from '../../domain/appUpdate.ts';
import { APP_VERSION } from '../../config/appVersion.ts';

const KEY = 'update.availableInfo';

let cache: UpdateInfo | null | undefined;
const listeners = new Set<() => void>();

function load(): UpdateInfo | null {
  try {
    const raw = appStorage.getString(KEY);
    if (!raw) return null;
    const info = JSON.parse(raw) as UpdateInfo;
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

export function useAvailableUpdate(): UpdateInfo | null {
  return useSyncExternalStore(subscribe, getAvailableUpdate, getAvailableUpdate);
}
