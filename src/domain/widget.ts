/**
 * Isi widget layar utama. App menyusun satu "potret" data; sisi Android yang menggambar dan memilih apa yang
 * berlaku sekarang, karena widget tetap berjalan saat app tertutup. Penjelasannya di `docs/notes/widget.md`.
 */
import { FRAME_IDS, FRAME_RULES, frameProgress, type FrameId, type FrameStats } from './avatarFrame.ts';
import { alarmIdentifier } from './alarmOsSync.ts';
import type { FlameCell, FlameView } from './flame.ts';
import { addDays } from './homeSummary.ts';
import { expandOccurrences } from './occurrences.ts';
import { toAcademicTitleCase } from './sanitizer.ts';
import type { Stage } from './profile.ts';
import { localDateStr, mondayOf } from './time.ts';
import type { Course, Event, EventException, Reminder, Task } from './types.ts';

export const WIDGET_SECTIONS = [
  { id: 'schedule', kinds: ['next', 'today', 'mini'] },
  { id: 'tasks', kinds: ['tasks', 'taskKayo'] },
  { id: 'profile', kinds: ['card', 'greeting', 'nextFrame', 'photo'] },
  { id: 'flame', kinds: ['streak', 'streakWeek'] },
  { id: 'add', kinds: ['addKayo', 'addRow', 'addTask'] },
  { id: 'mix', kinds: ['summary', 'nextAdd'] },
] as const;
export type WidgetSectionId = (typeof WIDGET_SECTIONS)[number]['id'];
export type WidgetKind = (typeof WIDGET_SECTIONS)[number]['kinds'][number];

/** Kolom x baris saat pertama dipasang; harus sama dengan `res/xml/widget_*.xml`. */
export const WIDGET_CELLS: Record<WidgetKind, readonly [number, number]> = {
  next: [4, 2], today: [4, 3], mini: [2, 2],
  tasks: [4, 2], taskKayo: [2, 2],
  card: [4, 2], greeting: [4, 2], nextFrame: [4, 2], photo: [2, 2],
  streak: [2, 2], streakWeek: [4, 2],
  addKayo: [4, 1], addRow: [4, 1], addTask: [4, 1],
  summary: [4, 3], nextAdd: [4, 3],
};

/** Jadwal disiapkan sejauh ini, jadi widget tetap benar walau app tidak dibuka dua pekan. */
const DAYS_AHEAD = 14;
const MAX_TASKS = 12;

export interface WidgetClass {
  day: string;
  start: number;
  end: number;
  title: string;
  room: string;
  kind: Event['kind'];
}

export interface WidgetTask {
  id: string;
  title: string;
  due: number;
  hasTime: boolean;
  /** Pengingat yang dibatalkan bila tugas dicentang dari widget. */
  reminders: string[];
}

export interface WidgetSource {
  semesterId: string;
  courses: Course[];
  events: Event[];
  exceptions: EventException[];
  tasks: Task[];
  reminders: Reminder[];
}

export function widgetClasses(source: WidgetSource, today: string): WidgetClass[] {
  const events = source.events.filter((e) => e.semesterId === source.semesterId && !e.deletedAt);
  const byId = new Map(events.map((e) => [e.id, e]));
  const courses = new Map(source.courses.map((c) => [c.id, c]));
  return expandOccurrences(events, source.exceptions, today, addDays(today, DAYS_AHEAD)).flatMap((o) => {
    const event = byId.get(o.eventId);
    if (!event) return [];
    const course = event.courseId ? courses.get(event.courseId)?.name : undefined;
    return [{ day: o.date, start: o.startMin, end: o.endMin, title: event.title || course || '', room: o.room ?? '', kind: event.kind }];
  });
}

/** Tugas yang belum selesai menurut tenggat, dan jumlah seluruhnya. */
export function widgetTasks(source: WidgetSource): { list: WidgetTask[]; total: number } {
  const open = source.tasks
    .filter((t) => t.semesterId === source.semesterId && !t.deletedAt && t.status !== 'DONE')
    .sort((a, b) => a.dueAt - b.dueAt);
  const list = open.slice(0, MAX_TASKS).map((task) => ({
    id: task.id,
    title: task.title,
    due: task.dueAt,
    hasTime: task.dueHasTime,
    reminders: source.reminders
      .filter((r) => r.taskId === task.id)
      .map((r) => alarmIdentifier({ reminderId: r.id, occurrenceKey: `due:${task.dueAt}` })),
  }));
  return { list, total: open.length };
}

/** Tugas dari jendela kecil widget, dengan bawaan yang sama seperti form "Tugas baru". */
export function widgetTaskToRow(item: { id: string; title: string; due: number; at: number }, semesterId: string): Task {
  return {
    id: item.id,
    semesterId,
    title: toAcademicTitleCase(item.title),
    type: 'ASSIGNMENT',
    status: 'TODO',
    dueAt: item.due,
    dueHasTime: true,
    priority: 1,
    createdAt: item.at,
    updatedAt: item.at,
  };
}

/** Tugas yang beres pekan ini, untuk Kartu saya. */
export function doneThisWeek(tasks: Task[], today: string): number {
  const week = mondayOf(today);
  return tasks.filter(
    (t) => !t.deletedAt && t.status === 'DONE' && t.completedAt !== undefined && mondayOf(localDateStr(t.completedAt)) === week
  ).length;
}

export interface NextFrame {
  id: FrameId;
  current: number;
  goal: number;
}

/** Bingkai terkunci yang paling dekat terbuka. Toga menunggu pengakuan pengguna, jadi tidak ikut. */
export function nextFrame(stats: FrameStats, stage: Stage, unlocked: readonly FrameId[]): NextFrame | null {
  const options = FRAME_IDS.filter((id) => {
    const rule = FRAME_RULES[id];
    return !unlocked.includes(id) && rule.stat !== null && rule.stat !== 'graduated' && (rule.stage ?? stage) === stage;
  }).map((id) => ({ id, current: frameProgress(id, stats), goal: FRAME_RULES[id].goal }));
  return options.reduce<NextFrame | null>(
    (best, item) => (best === null || item.current / item.goal > best.current / best.goal ? item : best),
    null
  );
}

/** Tujuh hari pekan ini, lengkap dengan tanggalnya: Android tahu sendiri bila pekannya sudah lewat. */
export function widgetWeek(view: Pick<FlameView, 'day' | 'week'>): { day: string; cell: FlameCell }[] {
  const monday = mondayOf(view.day);
  return view.week.map((cell, i) => ({ day: addDays(monday, i), cell }));
}
