// Isi form "Tugas baru" / "Ubah tugas".
import type { Task, TaskPriority } from './types.ts';
import { localDateStr } from './time.ts';
import { sortReminderSpecs, type ReminderSpec } from './reminderOffsets.ts';

export const END_OF_DAY_MIN = 23 * 60 + 59;

export interface TaskDraft {
  title: string;
  courseId?: string;
  /** Pertemuan asal, opsional. */
  meetingId?: string;
  dueDate: string;
  dueMinutes: number;
  allDay: boolean;
  priority: TaskPriority;
  notes: string;
  reminders: ReminderSpec[];
}

/** Tugas baru: tenggat besok 23:59, satu pengingat 3 jam sebelumnya. */
export function newTaskDraft(now: number, courseId?: string): TaskDraft {
  return {
    title: '',
    courseId,
    dueDate: localDateStr(now + 86_400_000),
    dueMinutes: END_OF_DAY_MIN,
    allDay: false,
    priority: 1,
    notes: '',
    reminders: [{ offsetMin: 180, channel: 'NOTIFICATION' }],
  };
}

export function taskToDraft(task: Task, reminders: ReminderSpec[]): TaskDraft {
  const due = new Date(task.dueAt);
  const hasTime = task.dueHasTime !== false;
  return {
    title: task.title,
    courseId: task.courseId,
    meetingId: task.meetingId,
    dueDate: localDateStr(task.dueAt),
    dueMinutes: hasTime ? due.getHours() * 60 + due.getMinutes() : END_OF_DAY_MIN,
    allDay: !hasTime,
    priority: task.priority,
    notes: task.notes ?? '',
    reminders: sortReminderSpecs(reminders),
  };
}

export function draftDueAt(draft: Pick<TaskDraft, 'dueDate' | 'dueMinutes' | 'allDay'>): number {
  const [year, month, day] = draft.dueDate.split('-').map(Number);
  const minutes = draft.allDay ? END_OF_DAY_MIN : draft.dueMinutes;
  return new Date(year!, month! - 1, day!, Math.floor(minutes / 60), minutes % 60).getTime();
}

/** Tunda sekian hari dengan jam yang sama. Yang sudah terlambat dihitung dari hari ini, supaya tidak tetap terlambat. */
export function postponedDue(dueAt: number, days: number, now: number): number {
  const due = new Date(dueAt);
  if (dueAt < now) {
    const today = new Date(now);
    due.setFullYear(today.getFullYear(), today.getMonth(), today.getDate());
  }
  due.setDate(due.getDate() + days);
  return due.getTime();
}

export function isDraftChanged(initial: TaskDraft, current: TaskDraft): boolean {
  const shape = (d: TaskDraft) =>
    JSON.stringify([
      d.title.trim(),
      d.courseId ?? null,
      d.meetingId ?? null,
      d.dueDate,
      d.allDay ? null : d.dueMinutes,
      d.allDay,
      d.priority,
      d.notes.trim(),
      sortReminderSpecs(d.reminders).map((r) => [r.offsetMin, r.channel]),
    ]);
  return shape(initial) !== shape(current);
}
