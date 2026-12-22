import type { TaskPriority, TaskStatus } from './types.ts';

const HOUR = 3_600_000;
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
  if (hoursLeft <= 24) return 2;
  if (hoursLeft <= 72) return (task.priority < 1 ? 1 : task.priority) as TaskPriority;
  return task.priority;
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
