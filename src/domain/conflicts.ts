import type { TimeSpan } from './types.ts';

/**
 * Mendeteksi apakah dua rentang waktu tumpang tindih (bentrok).
 * Aturan: bersentuhan (misal selesai 09:00 dan mulai 09:00) BUKAN bentrok.
 *
 * @param a Rentang waktu A (startMin, endMin)
 * @param b Rentang waktu B (startMin, endMin)
 * @returns boolean true jika ada tumpang tindih waktu
 */
export function overlaps(a: TimeSpan, b: TimeSpan): boolean {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}
