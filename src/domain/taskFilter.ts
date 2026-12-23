import type { TaskPriority, TaskType } from './types.ts';
import { localDateStr, localTodayStr } from './time.ts';

export type TaskDueWindow = 'ALL' | 'TODAY' | 'WEEK';
export type TaskSort = 'deadline' | 'priority' | 'course' | 'newest';

export interface TaskFilterOptions {
  courseId: string | null;
  priority: TaskPriority | null;
  taskType: TaskType | null;
  dueWindow: TaskDueWindow;
  hasNotesOnly: boolean;
  sortBy: TaskSort;
}

export const DEFAULT_TASK_FILTERS: TaskFilterOptions = {
  courseId: null,
  priority: null,
  taskType: null,
  dueWindow: 'ALL',
  hasNotesOnly: false,
  sortBy: 'deadline',
};

export interface FilterableTask {
  courseId?: string | null;
  courseName?: string;
  effectivePriority: TaskPriority;
  type?: TaskType | null;
  notes?: string | null;
  dueAt: number;
  createdAt: number;
}

/** Ada saringan atau urutan yang berbeda dari bawaan (penanda titik di ikon filter). */
export function isTaskFilterActive(filters: TaskFilterOptions): boolean {
  return (
    filters.courseId !== null ||
    filters.priority !== null ||
    filters.taskType !== null ||
    filters.dueWindow !== 'ALL' ||
    filters.hasNotesOnly ||
    filters.sortBy !== 'deadline'
  );
}

export function filterAndSortTasks<T extends FilterableTask>(
  items: T[],
  filters: TaskFilterOptions,
  now: number
): T[] {
  const today = localTodayStr(now);
  const horizon = now + 7 * 86_400_000;
  const result = items.filter(
    (task) =>
      (filters.courseId === null || task.courseId === filters.courseId) &&
      (filters.priority === null || task.effectivePriority === filters.priority) &&
      (filters.taskType === null || task.type === filters.taskType) &&
      (!filters.hasNotesOnly || Boolean(task.notes?.trim())) &&
      (filters.dueWindow !== 'TODAY' || localDateStr(task.dueAt) === today) &&
      (filters.dueWindow !== 'WEEK' || (task.dueAt >= now && task.dueAt <= horizon))
  );
  if (filters.sortBy === 'priority') result.sort((a, b) => b.effectivePriority - a.effectivePriority);
  else if (filters.sortBy === 'course') result.sort((a, b) => (a.courseName ?? '').localeCompare(b.courseName ?? ''));
  else if (filters.sortBy === 'newest') result.sort((a, b) => b.createdAt - a.createdAt);
  return result;
}

/** Tugas berjenis itu dengan tenggat paling dekat; yang belum lewat didahulukan. */
export function nearestTaskOfType<T extends FilterableTask>(items: T[], type: TaskType, now: number): T | undefined {
  const sorted = items.filter((task) => task.type === type).sort((a, b) => a.dueAt - b.dueAt);
  return sorted.find((task) => task.dueAt >= now) ?? sorted[0];
}
