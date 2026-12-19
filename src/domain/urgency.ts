import type { TaskPriority, TaskStatus } from './types.ts';

const HOUR = 3_600_000; // ms per jam
const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  0: 20,  // Rendah
  1: 60,  // Sedang
  2: 120, // Tinggi
};

/**
 * Eskalasi prioritas otomatis mendekati tenggat (hanya naik, tidak pernah turun):
 * - Sisa <= 24 jam (atau terlambat) -> Tinggi (2)
 * - Sisa <= 72 jam (1-3 hari)       -> minimal Sedang (1)
 * - Tugas selesai (DONE)            -> tetap prioritas awal
 */
export function effectivePriority(
  task: { dueAt: number; priority: TaskPriority; status?: TaskStatus },
  now: number
): TaskPriority {
  if (task.status === 'DONE') return task.priority;
  const hoursLeft = (task.dueAt - now) / HOUR;
  if (hoursLeft <= 24) return 2;
  if (hoursLeft <= 72) return (task.priority < 1 ? 1 : task.priority) as TaskPriority;
  return task.priority;
}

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
