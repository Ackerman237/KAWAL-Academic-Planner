import i18n from '../../i18n/index.ts';
import { daysFull, monthsAbbr } from '../../i18n/dateNames.ts';
import type { Course, Task, TaskPriority, TaskType } from '../../domain/types.ts';
import { isTaskArchivedByAge, type TaskArchivePolicy } from '../../domain/taskArchive.ts';
import { unarchiveTaskManually } from './taskArchiveRepo.ts';
import { urgencyScore, effectivePriority } from '../../domain/urgency.ts';
import { createCourseMap } from './coursesRepo.ts';
import { getActiveSemesterIdFromDb } from './semestersRepo.ts';
import { getDb, runInTransaction } from '../db/client.ts';
import { playSound } from '../../features/sound/soundEngine.ts';
import { MOCK_TASKS } from '../mockData.ts';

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

export function getTasksFromDb(semesterId?: string): Task[] {
  const targetSemesterId = semesterId ?? getActiveSemesterIdFromDb();
  const db = getDb();
  if (!db) {
    return targetSemesterId ? MOCK_TASKS.filter((t) => t.semesterId === targetSemesterId) : MOCK_TASKS;
  }

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      `SELECT * FROM tasks WHERE semester_id = ? AND deleted_at IS NULL;`,
      [targetSemesterId]
    ) as any[];

    if (!rows || rows.length === 0) return [];

    return rows.map((r: any) => ({
      id: r.id,
      semesterId: r.semester_id,
      courseId: r.course_id ?? undefined,
      seriesId: r.series_id ?? undefined,
      meetingId: r.meeting_id ?? undefined,
      title: r.title,
      notes: r.notes ?? undefined,
      type: r.type,
      dueAt: r.due_at,
      dueHasTime: Boolean(r.due_has_time),
      priority: r.priority,
      status: r.status,
      completedAt: r.completed_at ?? undefined,
      deletedAt: r.deleted_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (err) {
    console.error('Failed to load tasks from SQLite:', err);
    return [];
  }
}

export function insertTaskToDb(task: Task): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `INSERT INTO tasks (id, semester_id, course_id, series_id, meeting_id, title, notes, type, due_at, due_has_time, priority, status, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        task.id,
        task.semesterId,
        task.courseId ?? null,
        task.seriesId ?? null,
        task.meetingId ?? null,
        task.title,
        task.notes ?? null,
        task.type,
        task.dueAt,
        task.dueHasTime ? 1 : 0,
        task.priority,
        task.status,
        task.completedAt ?? null,
        task.createdAt,
        task.updatedAt,
      ]
    );
  } catch (err) {
    console.error('Failed to insert task to SQLite:', err);
    throw err;
  }
}

export function insertTaskSeriesToDb(
  baseTask: Task,
  count: number,
  intervalWeeks: number = 1
): Task[] {
  const createdTasks: Task[] = [];
  const seriesId = `series-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const baseTitle = baseTask.title.trim();

  for (let i = 0; i < count; i++) {
    const taskDueDate = baseTask.dueAt + i * intervalWeeks * 7 * 86_400_000;
    const taskId = `task-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 6)}`;

    let taskTitle = baseTitle;
    if (count > 1) {
      const lower = baseTitle.toLowerCase();
      if (
        lower.includes('modul') ||
        lower.includes('laporan') ||
        lower.includes('pertemuan') ||
        lower.includes('tugas')
      ) {
        const cleanBase = baseTitle.replace(/\s*\d+$/, '');
        taskTitle = `${cleanBase} ${i + 1}`;
      } else {
        taskTitle = `${baseTitle} (${i + 1}/${count})`;
      }
    }

    const taskItem: Task = {
      ...baseTask,
      id: taskId,
      seriesId,
      title: taskTitle,
      dueAt: taskDueDate,
    };
    createdTasks.push(taskItem);
  }

  runInTransaction(() => {
    for (const t of createdTasks) insertTaskToDb(t);
  });

  return createdTasks;
}

/** Simpan hasil form "Ubah tugas". Status dan seri tidak ikut berubah. */
export function updateTaskInDb(task: Task): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `UPDATE tasks SET semester_id = ?, course_id = ?, meeting_id = ?, title = ?, notes = ?, due_at = ?, due_has_time = ?, priority = ?, updated_at = ? WHERE id = ?;`,
      [
        task.semesterId,
        task.courseId ?? null,
        task.meetingId ?? null,
        task.title,
        task.notes ?? null,
        task.dueAt,
        task.dueHasTime ? 1 : 0,
        task.priority,
        task.updatedAt,
        task.id,
      ]
    );
  } catch (err) {
    console.error('Failed to update task in SQLite:', err);
    throw err;
  }
}

export function updateTaskDueAtInDb(taskId: string, dueAt: number): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `UPDATE tasks SET due_at = ?, updated_at = ? WHERE id = ?;`,
      [dueAt, Date.now(), taskId]
    );
  } catch (err) {
    console.error('Failed to update task due date in SQLite:', err);
    throw err;
  }
}

export function updateTaskNotesInDb(taskId: string, notes: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `UPDATE tasks SET notes = ?, updated_at = ? WHERE id = ?;`,
      [notes, Date.now(), taskId]
    );
  } catch (err) {
    console.error('Failed to update task notes in SQLite:', err);
    throw err;
  }
}

/** Tugas yang dicentang dari widget: waktunya saat dicentang, dan tanpa bunyi. Yang sudah tidak ada dilewati. */
export function finishTasksFromWidget(done: readonly { id: string; at: number }[]): void {
  for (const { id, at } of done) toggleTaskDoneInDb(id, true, at);
}

export function toggleTaskDoneInDb(taskId: string, isDone: boolean, doneAt?: number): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();

    const row = expoDb.getFirstSync(
      'SELECT status, prev_status FROM tasks WHERE id = ?;',
      [taskId]
    ) as { status: string; prev_status: string | null } | null;
    // Sudah selesai lebih dulu di app: waktu selesainya jangan ditimpa.
    if (doneAt !== undefined && row?.status === 'DONE') return;

    const current = row?.status ?? 'TODO';
    const status = isDone ? 'DONE' : row?.prev_status ?? 'TODO';
    const prevStatus = isDone ? (current !== 'DONE' ? current : row?.prev_status ?? null) : null;
    const completedAt = isDone ? doneAt ?? now : null;

    expoDb.runSync(
      'UPDATE tasks SET status = ?, prev_status = ?, completed_at = ?, updated_at = ? WHERE id = ?;',
      [status, prevStatus, completedAt, now, taskId]
    );
    if (isDone) {
      if (doneAt === undefined) playSound('done');
    } else {
      unarchiveTaskManually(taskId);
    }
  } catch (err) {
    console.error('Failed to toggle task status in SQLite:', err);
    throw err;
  }
}

/** Hapus tugas (soft delete, sama seperti hapus mata kuliah). */
export function deleteTaskInDb(taskId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    expoDb.runSync('UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ?;', [now, now, taskId]);
  } catch (err) {
    console.error('Failed to delete task in SQLite:', err);
    throw err;
  }
}

export interface EnrichedTaskItem extends Task {
  courseName?: string;
  courseColorKey?: string;
  urgency: number;
  effectivePriority: TaskPriority;
  formattedDue: string;
  overdueText?: string;
}

export type TasksTab = 'ALL' | 'URGENT' | 'DONE';

export interface TasksViewData {
  totalActiveCount: number;
  urgentCount: number;
  doneCount: number;
  overdueTasks: EnrichedTaskItem[];
  thisWeekTasks: EnrichedTaskItem[];
  laterTasks: EnrichedTaskItem[];
  doneTasks: EnrichedTaskItem[];
  urgentTasks: EnrichedTaskItem[];
}

export function formatTaskDueDate(epochMs: number, dueHasTime: boolean = true): string {
  const d = new Date(epochMs);
  const dayName = daysFull()[d.getDay()] ?? '';
  const dateNum = d.getDate();
  const monthName = monthsAbbr()[d.getMonth()] ?? '';
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');

  if (!dueHasTime) {
    return i18n.t('tasks.dueDate', { day: dayName, date: dateNum, month: monthName });
  }
  return i18n.t('tasks.dueDateTime', {
    day: dayName,
    date: dateNum,
    month: monthName,
    time: `${hours}:${minutes}`,
  });
}

/** Baris tenggat di kartu: tugas terlambat diberi keterangan lama terlambatnya. */
export function formatTaskDueLine(task: {
  dueAt: number;
  dueHasTime?: boolean;
  formattedDue: string;
  overdueText?: string;
}): string {
  if (!task.overdueText) return task.formattedDue;
  const d = new Date(task.dueAt);
  const due = i18n.t(task.dueHasTime === false ? 'tasks.overdueDate' : 'tasks.overdueDateTime', {
    day: daysFull()[d.getDay()] ?? '',
    date: d.getDate(),
    month: monthsAbbr()[d.getMonth()] ?? '',
    time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`,
  });
  return `${due} · ${task.overdueText.toLowerCase()}`;
}

/** Keterangan lama terlambat: menit, lalu jam, lalu selisih hari di kalender setelah 24 jam. */
export function formatOverdueText(dueAt: number, now: number): string {
  const diffMs = now - dueAt;
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  if (diffMs >= 86_400_000) {
    const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(dueAt).setHours(0, 0, 0, 0)) / 86_400_000);
    return i18n.t('tasks.overdueDays', { count: days });
  }
  return hours > 0
    ? i18n.t('tasks.overdueHours', { hours, minutes })
    : i18n.t('tasks.overdueMin', { minutes });
}

export function formatTaskDoneOn(completedAt: number | null | undefined): string | null {
  if (!completedAt) return null;
  const d = new Date(completedAt);
  return i18n.t('tasks.doneOn', {
    day: daysFull()[d.getDay()] ?? '',
    date: d.getDate(),
    month: monthsAbbr()[d.getMonth()] ?? '',
  });
}

export function filterActiveTasks(tasks: Task[], semesterId: string): Task[] {
  return tasks.filter(
    (t) => t.semesterId === semesterId && t.status !== 'DONE' && !t.deletedAt
  );
}

export function filterOverdueTasks(tasks: Task[], semesterId: string, now: number): Task[] {
  return tasks
    .filter((t) => t.semesterId === semesterId && t.status !== 'DONE' && !t.deletedAt && t.dueAt < now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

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

export function buildTasksViewData(params: {
  allTasks: Task[];
  allCourses: Course[];
  semesterId: string;
  nowTime: number;
  archivePolicy?: TaskArchivePolicy;
  manuallyArchivedIds?: string[];
}): TasksViewData {
  const { allTasks, allCourses, semesterId, nowTime, archivePolicy = 'NEVER', manuallyArchivedIds = [] } = params;

  const courseMap = createCourseMap(allCourses);
  const activeTasks = filterActiveTasks(allTasks, semesterId);
  const doneTasksRaw = allTasks.filter(
    (t) =>
      t.semesterId === semesterId &&
      t.status === 'DONE' &&
      !t.deletedAt &&
      !manuallyArchivedIds.includes(t.id) &&
      !isTaskArchivedByAge(t, archivePolicy, nowTime)
  );

  const endOfWeekHorizon = nowTime + 7 * 86_400_000;

  const enrich = (task: Task): EnrichedTaskItem => {
    const course = task.courseId ? courseMap.get(task.courseId) : undefined;
    const isOverdue = task.status !== 'DONE' && task.dueAt < nowTime;
    const overdueText = isOverdue ? formatOverdueText(task.dueAt, nowTime) : undefined;

    return {
      ...task,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      urgency: urgencyScore(task, nowTime),
      effectivePriority: effectivePriority(task, nowTime),
      formattedDue: formatTaskDueDate(task.dueAt, task.dueHasTime),
      overdueText,
    };
  };

  const overdueTasks: EnrichedTaskItem[] = [];
  const thisWeekTasks: EnrichedTaskItem[] = [];
  const laterTasks: EnrichedTaskItem[] = [];

  for (const t of activeTasks) {
    const enriched = enrich(t);
    if (t.dueAt < nowTime) {
      overdueTasks.push(enriched);
    } else if (t.dueAt <= endOfWeekHorizon) {
      thisWeekTasks.push(enriched);
    } else {
      laterTasks.push(enriched);
    }
  }

  overdueTasks.sort((a, b) => a.dueAt - b.dueAt);
  thisWeekTasks.sort((a, b) => a.dueAt - b.dueAt);
  laterTasks.sort((a, b) => a.dueAt - b.dueAt);

  const doneTasks = doneTasksRaw
    .map(enrich)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const urgentTasks = activeTasks
    .map(enrich)
    .filter((t) => t.dueAt < nowTime || t.effectivePriority === 2 || t.urgency > 200)
    .sort((a, b) => b.urgency - a.urgency);

  return {
    totalActiveCount: activeTasks.length,
    urgentCount: urgentTasks.length,
    doneCount: doneTasks.length,
    overdueTasks,
    thisWeekTasks,
    laterTasks,
    doneTasks,
    urgentTasks,
  };
}
