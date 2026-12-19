import type { Task } from './types.ts';

export type TaskArchivePolicy = '7D' | '30D' | 'NEVER';

export const DEFAULT_TASK_ARCHIVE_POLICY: TaskArchivePolicy = '7D';

export const TASK_ARCHIVE_MAX_AGE_MS: Record<TaskArchivePolicy, number | null> = {
  '7D': 7 * 86_400_000,
  '30D': 30 * 86_400_000,
  NEVER: null,
};

export function normalizeTaskArchivePolicy(raw: string | undefined | null): TaskArchivePolicy {
  if (raw === '7D' || raw === '30D' || raw === 'NEVER') return raw;
  return DEFAULT_TASK_ARCHIVE_POLICY;
}

/** Mengembalikan true jika tugas DONE sudah melewati batas umur arsip di Daftar Tugas. */
export function isTaskArchivedByAge(
  task: Pick<Task, 'status' | 'completedAt'>,
  policy: TaskArchivePolicy,
  nowTime: number
): boolean {
  if (policy === 'NEVER' || task.status !== 'DONE' || !task.completedAt) return false;
  const maxAgeMs = TASK_ARCHIVE_MAX_AGE_MS[policy];
  return maxAgeMs !== null && nowTime - task.completedAt >= maxAgeMs;
}
