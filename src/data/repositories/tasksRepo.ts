import type { Task, TaskPriority, TaskType, TaskStatus } from '../../domain/types.ts';

export interface CreateTaskInput {
  id: string;
  semesterId: string;
  courseId?: string;
  title: string;
  notes?: string;
  type?: TaskType;
  dueAt: number;
  dueHasTime?: boolean;
  priority?: TaskPriority;
}

/**
 * Filter tugas aktif (belum selesai & belum dihapus).
 */
export function filterActiveTasks(tasks: Task[], semesterId: string): Task[] {
  return tasks.filter(
    (t) => t.semesterId === semesterId && t.status !== 'DONE' && !t.deletedAt
  );
}

/**
 * Filter tugas terlambat (aktif dan dueAt < now).
 */
export function filterOverdueTasks(tasks: Task[], semesterId: string, now: number): Task[] {
  return tasks
    .filter((t) => t.semesterId === semesterId && t.status !== 'DONE' && !t.deletedAt && t.dueAt < now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

/**
 * Keyset pagination untuk riwayat tugas yang sudah selesai (DONE).
 * Menggunakan completedAt sebagai kursor berurut DESC.
 */
export function paginateCompletedTasks(
  tasks: Task[],
  semesterId: string,
  cursorCompletedAt?: number,
  limit: number = 30
): { items: Task[]; nextCursor?: number; hasMore: boolean } {
  const doneTasks = tasks
    .filter((t) => t.semesterId === semesterId && t.status === 'DONE' && !t.deletedAt)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const startIndex = cursorCompletedAt
    ? doneTasks.findIndex((t) => (t.completedAt ?? 0) < cursorCompletedAt)
    : 0;

  if (startIndex === -1) {
    return { items: [], hasMore: false };
  }

  const pagedItems = doneTasks.slice(startIndex, startIndex + limit);
  const nextItem = doneTasks[startIndex + limit];
  const nextCursor = nextItem?.completedAt;

  return {
    items: pagedItems,
    nextCursor,
    hasMore: Boolean(nextCursor),
  };
}
