import type { TaskPriority } from './types.ts';

const HOUR = 3_600_000; // ms per jam
const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  0: 20,  // Rendah
  1: 60,  // Sedang
  2: 120, // Tinggi
};

/**
 * Menghitung skor urgensi tugas dengan algoritma peluruhan kontinu (half-life 48 jam).
 * - Tugas terlambat selalu menghasilkan skor tertinggi (> 10.000).
 * - Semakin lama tugas terlambat, skornya semakin naik (didahulukan).
 * - Tugas aktif meluruh mulus tanpa lonjakan diskrit di batas 24 jam atau 3 hari.
 *
 * @param task Objek tugas dengan dueAt (epoch ms) dan priority (0, 1, 2)
 * @param now Waktu acuan saat ini (epoch ms)
 * @returns Skor urgensi (angka desimal terurut)
 */
export function urgencyScore(
  task: { dueAt: number; priority: TaskPriority },
  now: number
): number {
  const hoursLeft = (task.dueAt - now) / HOUR;
  const p = PRIORITY_WEIGHT[task.priority];

  if (hoursLeft < 0) {
    // Terlambat: batas maksimal penalti keterlambatan adalah 30 hari (720 jam)
    const overdueHoursCapped = Math.min(-hoursLeft, 24 * 30);
    return 10_000 + overdueHoursCapped + p;
  }

  // Peluruhan kontinu: 500 * (0.5)^(hoursLeft / 48) + bobot prioritas
  return 500 * Math.pow(0.5, hoursLeft / 48) + p;
}
