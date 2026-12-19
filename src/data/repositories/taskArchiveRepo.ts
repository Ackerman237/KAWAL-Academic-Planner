import { appStorage } from '../storage/appStorage.ts';
import {
  normalizeTaskArchivePolicy,
  type TaskArchivePolicy,
} from '../../domain/taskArchive.ts';

const TASK_ARCHIVE_PREF_KEY = 'kawal_task_archive_policy';
const MANUAL_ARCHIVED_TASK_IDS_KEY = 'kawal_manual_archived_task_ids';

export function getTaskArchivePreference(): TaskArchivePolicy {
  try {
    return normalizeTaskArchivePolicy(appStorage.getString(TASK_ARCHIVE_PREF_KEY));
  } catch {
    return normalizeTaskArchivePolicy(null);
  }
}

export function setTaskArchivePreference(policy: TaskArchivePolicy): void {
  try {
    appStorage.setString(TASK_ARCHIVE_PREF_KEY, policy);
  } catch {
    // Abaikan kegagalan storage di lingkungan tanpa MMKV
  }
}

export function getManuallyArchivedTaskIds(): string[] {
  try {
    const raw = appStorage.getString(MANUAL_ARCHIVED_TASK_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function archiveTasksManually(taskIds: string[]): void {
  if (taskIds.length === 0) return;
  try {
    const merged = Array.from(new Set([...getManuallyArchivedTaskIds(), ...taskIds]));
    appStorage.setString(MANUAL_ARCHIVED_TASK_IDS_KEY, JSON.stringify(merged));
  } catch {
    // Abaikan kegagalan storage di lingkungan tanpa MMKV
  }
}

export function unarchiveTaskManually(taskId: string): void {
  try {
    const next = getManuallyArchivedTaskIds().filter((id) => id !== taskId);
    appStorage.setString(MANUAL_ARCHIVED_TASK_IDS_KEY, JSON.stringify(next));
  } catch {
    // Abaikan kegagalan storage di lingkungan tanpa MMKV
  }
}
