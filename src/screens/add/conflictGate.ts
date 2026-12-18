/**
 * Jembatan hasil keputusan dari modal konflik kembali ke form pemanggil.
 * Modal konflik adalah route terpisah (expo-router), sehingga keputusan
 * "Simpan tetap" / "Ubah jam" dikomunikasikan lewat resolver sementara ini.
 */
export type ConflictResolver = (saveAnyway: boolean) => void;

let resolver: ConflictResolver | null = null;

export function setConflictResolver(fn: ConflictResolver | null): void {
  resolver = fn;
}

export function resolveConflict(saveAnyway: boolean): void {
  const fn = resolver;
  resolver = null;
  fn?.(saveAnyway);
}
