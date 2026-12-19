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

/**
 * Mengambil seluruh tugas dari SQLite lokal (atau fallback mock).
 */
export function getTasksFromDb(semesterId?: string): Task[] {
  const targetSemesterId = semesterId ?? getActiveSemesterIdFromDb();
  const db = getDb();
  if (!db) {
    return targetSemesterId ? MOCK_TASKS.filter((t) => t.semesterId === targetSemesterId) : MOCK_TASKS;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Menyimpan tugas baru ke dalam database SQLite.
 */
export function insertTaskToDb(task: Task): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `INSERT INTO tasks (id, semester_id, course_id, series_id, title, notes, type, due_at, due_has_time, priority, status, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        task.id,
        task.semesterId,
        task.courseId ?? null,
        task.seriesId ?? null,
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

/**
 * Menyimpan serangkaian tugas mingguan berulang (misal Laporan Praktikum Modul 1..10)
 * dengan penomoran otomatis dan ID seri grup yang sama.
 */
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

    // Penomoran otomatis jika modul/laporan/pertemuan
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

  // Satu transaksi: gagal di tengah seri tidak meninggalkan seri setengah jadi
  runInTransaction(() => {
    for (const t of createdTasks) insertTaskToDb(t);
  });

  return createdTasks;
}

/**
 * Memperbarui tenggat (due_at) sebuah tugas di SQLite.
 */
export function updateTaskDueAtInDb(taskId: string, dueAt: number): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Memperbarui catatan (notes) sebuah tugas di SQLite.
 */
export function updateTaskNotesInDb(taskId: string, notes: string): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Mengubah status centang tugas (TODO <-> DONE) di SQLite.
 * Status non-DONE sebelumnya disimpan di kolom `prev_status` sehingga
 * un-toggle mengembalikan status asli (mis. DOING), bukan selalu TODO.
 */
export function toggleTaskDoneInDb(taskId: string, isDone: boolean): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();

    const row = expoDb.getFirstSync(
      'SELECT status, prev_status FROM tasks WHERE id = ?;',
      [taskId]
    ) as { status: string; prev_status: string | null } | null;

    const current = row?.status ?? 'TODO';
    const status = isDone ? 'DONE' : row?.prev_status ?? 'TODO';
    const prevStatus = isDone ? (current !== 'DONE' ? current : row?.prev_status ?? null) : null;
    const completedAt = isDone ? now : null;

    expoDb.runSync(
      'UPDATE tasks SET status = ?, prev_status = ?, completed_at = ?, updated_at = ? WHERE id = ?;',
      [status, prevStatus, completedAt, now, taskId]
    );
    // Satu titik untuk semua layar: suara "selesai" hanya saat tugas ditandai selesai.
    if (isDone) {
      playSound('done');
    } else {
      unarchiveTaskManually(taskId);
    }
  } catch (err) {
    console.error('Failed to toggle task status in SQLite:', err);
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


/**
 * Format timestamp milidetik ke string tampilan waktu yang rapi (UTC / Local)
 */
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

/**
 * Bulk Orchestrator untuk Layar Daftar Tugas.
 * Mengelompokkan tugas berdasarkan horison waktu (Terlambat, Minggu Ini, Nanti, Selesai)
 * dan menghitung skor urgensi di memori.
 */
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

  // Batas akhir "Minggu ini" (7 hari dari nowTime)
  const endOfWeekHorizon = nowTime + 7 * 86_400_000;

  const enrich = (task: Task): EnrichedTaskItem => {
    const course = task.courseId ? courseMap.get(task.courseId) : undefined;
    const isOverdue = task.status !== 'DONE' && task.dueAt < nowTime;
    let overdueText: string | undefined;

    if (isOverdue) {
      const diffMs = nowTime - task.dueAt;
      const days = Math.floor(diffMs / 86_400_000);
      const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
      const minutes = Math.floor((diffMs % 3_600_000) / 60_000);

      overdueText =
        days > 0
          ? i18n.t('tasks.overdueDays', { count: days })
          : hours > 0
            ? i18n.t('tasks.overdueHours', { hours, minutes })
            : i18n.t('tasks.overdueMin', { minutes });
    }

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

  // Urutkan tiap grup berdasarkan dueAt ASC
  overdueTasks.sort((a, b) => a.dueAt - b.dueAt);
  thisWeekTasks.sort((a, b) => a.dueAt - b.dueAt);
  laterTasks.sort((a, b) => a.dueAt - b.dueAt);

  const doneTasks = doneTasksRaw
    .map(enrich)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  // Tugas mendesak: Seluruh overdue + tugas prioritas tinggi atau due dalam 48 jam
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
