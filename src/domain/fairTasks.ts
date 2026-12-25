import { addDays } from './homeSummary.ts';
import { localDateStr } from './time.ts';
import type { Task } from './types.ts';

/**
 * Tugas yang dihitung untuk hadiah (aturan di `docs/notes/rencana-kayo-di-app.md`, bagian 5).
 * Selalu dihitung ulang dari keadaan tugas, jadi centang yang dibatalkan ikut hilang.
 */
type DoneTask = Task & { completedAt: number };

/** Dibuat dan dicentang dalam jarak ini terhitung satu tugas. */
const BURST_MS = 10 * 60_000;

const isDone = (task: Task): task is DoneTask =>
  !task.deletedAt && task.status === 'DONE' && task.completedAt !== undefined;

/** Yang selesai sebelum hari ini, urut waktu selesai; tugas yang dibuat dan dicentang beruntun dihitung satu. */
export function settledTasks(tasks: Task[], today: string): DoneTask[] {
  const kept: DoneTask[] = [];
  const done = tasks.filter(isDone).filter((t) => localDateStr(t.completedAt) < today);
  for (const task of done.sort((a, b) => a.completedAt - b.completedAt)) {
    let burst = false;
    for (let i = kept.length - 1; i >= 0 && !burst; i--) {
      const other = kept[i]!;
      if (task.completedAt - other.completedAt >= BURST_MS) break;
      burst = Math.abs(task.createdAt - other.createdAt) < BURST_MS;
    }
    if (!burst) kept.push(task);
  }
  return kept;
}

/** Tugas sah: dibuat paling lambat sehari sebelum selesai, dan selesai sebelum tenggat. */
export function isFair(task: Task): boolean {
  return isDone(task) && task.completedAt <= task.dueAt && localDateStr(task.createdAt) < localDateStr(task.completedAt);
}

/** Tugas sah terbanyak yang pernah selesai dalam tujuh hari. */
export function bestWeek(settled: DoneTask[]): number {
  const days = settled.filter(isFair).map((t) => localDateStr(t.completedAt));
  let best = 0;
  let from = 0;
  days.forEach((day, i) => {
    while (addDays(days[from]!, 6) < day) from++;
    best = Math.max(best, i - from + 1);
  });
  return best;
}

/**
 * Rangkaian terpanjang tugas sah menurut urutan tenggat. Yang telat atau terlewat memutusnya;
 * yang belum jatuh tempo, belum sah, atau baru selesai hari ini tidak menambah dan tidak memutus.
 */
export function bestRun(tasks: Task[], settled: DoneTask[], today: string): number {
  const counted = new Set(settled.filter(isFair).map((t) => t.id));
  let run = 0;
  let best = 0;
  for (const task of tasks.filter((t) => !t.deletedAt).sort((a, b) => a.dueAt - b.dueAt)) {
    const late = isDone(task) ? task.completedAt > task.dueAt : task.status !== 'DONE' && localDateStr(task.dueAt) < today;
    if (late) run = 0;
    else if (counted.has(task.id)) best = Math.max(best, ++run);
  }
  return best;
}
