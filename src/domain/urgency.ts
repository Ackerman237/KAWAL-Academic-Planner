import type { TaskPriority, TaskStatus } from './types.ts';

const HOUR = 3_600_000;
/** Tenggat sedekat ini disebut segera, dan prioritasnya naik ke tinggi. */
const SOON_HOURS = 24;
const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  0: 20,
  1: 60,
  2: 120,
};

export function effectivePriority(
  task: { dueAt: number; priority: TaskPriority; status?: TaskStatus },
  now: number
): TaskPriority {
  if (task.status === 'DONE') return task.priority;
  const hoursLeft = (task.dueAt - now) / HOUR;
  if (hoursLeft <= SOON_HOURS) return 2;
  if (hoursLeft <= 72) return (task.priority < 1 ? 1 : task.priority) as TaskPriority;
  return task.priority;
}

/** Keadaan tenggat untuk warna: merah terlambat, kuning segera, selain itu biasa. */
export function dueTone(dueAt: number, now: number): 'overdue' | 'soon' | 'normal' {
  if (dueAt < now) return 'overdue';
  return dueAt - now <= SOON_HOURS * HOUR ? 'soon' : 'normal';
}

export function urgencyScore(
  task: { dueAt: number; priority: TaskPriority },
  now: number
): number {
  const hoursLeft = (task.dueAt - now) / HOUR;
  const p = PRIORITY_WEIGHT[task.priority];

  if (hoursLeft < 0) {
    const overdueHoursCapped = Math.min(-hoursLeft, 24 * 30);
    return 10_000 + overdueHoursCapped + p;
  }

  return 500 * Math.pow(0.5, hoursLeft / 48) + p;
}
