export const AUTO_BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export interface AutoBackupState {
  /** Akun yang menyalakan cadangan otomatis; kosong berarti mati. */
  enabledFor: string | undefined;
  lastAt: number;
  now: number;
  fingerprint: string;
  lastFingerprint: string | undefined;
  /** Jumlah mata kuliah, jadwal, dan tugas di HP. */
  items: number;
}

/**
 * Data kosong tidak pernah dicadangkan otomatis: Drive hanya menyimpan beberapa versi,
 * jadi cadangan kosong bisa mendorong keluar semua cadangan yang berisi.
 */
export function isAutoBackupDue(s: AutoBackupState): boolean {
  if (!s.enabledFor || s.items === 0) return false;
  if (s.fingerprint === s.lastFingerprint) return false;
  // Jam HP yang dimundurkan tidak boleh menahan cadangan selamanya.
  return Math.abs(s.now - s.lastAt) >= AUTO_BACKUP_INTERVAL_MS;
}

/** Sidik isi data (FNV-1a), cukup untuk tahu ada yang berubah. */
export function fingerprintOf(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}
