import type { Course, Task, TaskPriority, TaskType, TaskStatus } from '../../domain/types.ts';
import { urgencyScore } from '../../domain/urgency.ts';
import { createCourseMap } from './coursesRepo.ts';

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

export interface EnrichedTaskItem extends Task {
  courseName?: string;
  courseColorKey?: string;
  urgency: number;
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

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const INDONESIAN_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
];

/**
 * Format timestamp milidetik ke string tampilan waktu yang rapi (UTC / Local)
 */
export function formatTaskDueDate(epochMs: number, dueHasTime: boolean = true): string {
  const d = new Date(epochMs);
  const dayName = INDONESIAN_DAYS[d.getUTCDay()] ?? '';
  const dateNum = d.getUTCDate();
  const monthName = INDONESIAN_MONTHS[d.getUTCMonth()] ?? '';
  const hours = d.getUTCHours().toString().padStart(2, '0');
  const minutes = d.getUTCMinutes().toString().padStart(2, '0');

  if (!dueHasTime) {
    return `${dayName}, ${dateNum} ${monthName}`;
  }
  return `${dayName}, ${dateNum} ${monthName} • ${hours}:${minutes}`;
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
}): TasksViewData {
  const { allTasks, allCourses, semesterId, nowTime } = params;

  const courseMap = createCourseMap(allCourses);
  const activeTasks = filterActiveTasks(allTasks, semesterId);
  const doneTasksRaw = allTasks.filter(
    (t) => t.semesterId === semesterId && t.status === 'DONE' && !t.deletedAt
  );

  // Batas akhir "Minggu ini" (7 hari dari nowTime)
  const endOfWeekHorizon = nowTime + 7 * 86_400_000;

  const enrich = (task: Task): EnrichedTaskItem => {
    const course = task.courseId ? courseMap.get(task.courseId) : undefined;
    const isOverdue = task.status !== 'DONE' && task.dueAt < nowTime;
    let overdueText: string | undefined;

    if (isOverdue) {
      const diffMs = nowTime - task.dueAt;
      const days = Math.max(1, Math.floor(diffMs / 86_400_000));
      overdueText = `Terlambat ${days} hari`;
    }

    return {
      ...task,
      courseName: course?.name,
      courseColorKey: course?.colorKey ?? 'periwinkle',
      urgency: urgencyScore(task, nowTime),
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
    .filter((t) => t.dueAt < nowTime || t.priority === 2 || t.urgency > 200)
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
