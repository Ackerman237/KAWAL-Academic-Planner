/**
 * Adapter penyimpanan lokal persisten (MMKV) dengan fallback in-memory untuk test runner.
 */

export interface StorageAdapter {
  getBoolean(key: string): boolean | undefined;
  setBoolean(key: string, value: boolean): void;
  getString(key: string): string | undefined;
  setString(key: string, value: string): void;
  delete(key: string): void;
  clear(): void;
}

let storage: StorageAdapter;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { MMKV } = require('react-native-mmkv');
  const mmkv = new MMKV();
  storage = {
    getBoolean: (key: string) => mmkv.getBoolean(key),
    setBoolean: (key: string, value: boolean) => mmkv.set(key, value),
    getString: (key: string) => mmkv.getString(key),
    setString: (key: string, value: string) => mmkv.set(key, value),
    delete: (key: string) => mmkv.delete(key),
    clear: () => mmkv.clearAll(),
  };
} catch {
  const mem = new Map<string, any>();
  storage = {
    getBoolean: (key: string) => mem.get(key),
    setBoolean: (key: string, value: boolean) => mem.set(key, value),
    getString: (key: string) => mem.get(key),
    setString: (key: string, value: string) => mem.set(key, value),
    delete: (key: string) => mem.delete(key),
    clear: () => mem.clear(),
  };
}

export const appStorage = storage;
