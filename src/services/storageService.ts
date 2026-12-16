import * as FileSystem from 'expo-file-system';

const DB_NAME = 'app.db';

async function pathSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) return 0;
  if (!info.isDirectory) return info.size ?? 0;
  const names = await FileSystem.readDirectoryAsync(uri);
  const sizes = await Promise.all(names.map((n) => pathSize(`${uri.replace(/\/$/, '')}/${n}`)));
  return sizes.reduce((a, b) => a + b, 0);
}

/** Ukuran berkas database SQLite di perangkat (termasuk berkas -wal dan -shm). */
export async function getDatabaseBytes(): Promise<number> {
  const base = `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;
  const sizes = await Promise.all([base, `${base}-wal`, `${base}-shm`].map(pathSize));
  return sizes.reduce((a, b) => a + b, 0);
}

/** Ukuran folder cache aplikasi (berkas sementara). */
export async function getCacheBytes(): Promise<number> {
  const dir = FileSystem.cacheDirectory;
  return dir ? pathSize(dir) : 0;
}

/** Menghapus isi folder cache saja; database dan data akademik tidak disentuh. Mengembalikan byte yang dibebaskan. */
export async function clearCache(): Promise<number> {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return 0;
  const before = await pathSize(dir);
  const names = await FileSystem.readDirectoryAsync(dir);
  await Promise.all(
    names.map((n) =>
      FileSystem.deleteAsync(`${dir.replace(/\/$/, '')}/${n}`, { idempotent: true }).catch(() => undefined)
    )
  );
  const after = await pathSize(dir);
  return Math.max(0, before - after);
}
