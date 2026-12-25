import { buildCourseMeetings, isExtraMeeting, type CourseMeetings, type MeetingItem } from '../../domain/meetings.ts';
import { localTodayStr } from '../../domain/time.ts';
import type { Course, Meeting, MeetingFile, MeetingLink, Task } from '../../domain/types.ts';
import { getDb, runInTransaction } from '../db/client.ts';
import { getEventsFromDb, getExceptionsFromDb } from './calendarRepo.ts';
import { getCourseByIdFromDb } from './coursesRepo.ts';
import { getSemestersFromDb } from './semestersRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';

function open(): any {
  if (!getDb()) return null;
  const { openDatabaseSync } = require('expo-sqlite');
  return openDatabaseSync('app.db');
}

const toMeeting = (r: any): Meeting => ({
  id: r.id,
  courseId: r.course_id,
  eventId: r.event_id ?? undefined,
  date: r.date,
  title: r.title ?? undefined,
  notes: r.notes ?? undefined,
  isImportant: Boolean(r.is_important),
  doneAt: r.done_at ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toLink = (r: any): MeetingLink => ({
  id: r.id,
  meetingId: r.meeting_id,
  url: r.url,
  title: r.title ?? undefined,
  createdAt: r.created_at,
});

const toFile = (r: any): MeetingFile => ({
  id: r.id,
  meetingId: r.meeting_id,
  name: r.name,
  mime: r.mime ?? undefined,
  size: r.size ?? undefined,
  uri: r.uri,
  status: r.status,
  createdAt: r.created_at,
});

export function getMeetingsFromDb(): Meeting[] {
  return (open()?.getAllSync('SELECT * FROM meetings;') ?? []).map(toMeeting);
}

export function getMeetingLinksFromDb(): MeetingLink[] {
  return (open()?.getAllSync('SELECT * FROM meeting_links ORDER BY created_at ASC;') ?? []).map(toLink);
}

export function getMeetingFilesFromDb(): MeetingFile[] {
  return (open()?.getAllSync('SELECT * FROM meeting_files;') ?? []).map(toFile);
}

function filesOfCourse(courseId: string): MeetingFile[] {
  const rows = open()?.getAllSync(
    `SELECT f.* FROM meeting_files f JOIN meetings m ON m.id = f.meeting_id
     WHERE m.course_id = ? ORDER BY f.created_at ASC;`,
    [courseId]
  );
  return (rows ?? []).map(toFile);
}

export interface MeetingContent {
  links: MeetingLink[];
  files: MeetingFile[];
  tasks: Task[];
}

export const EMPTY_CONTENT: MeetingContent = { links: [], files: [], tasks: [] };

export interface CourseMeetingsData extends CourseMeetings {
  course: Course;
  /** Isi per id pertemuan; tidak ada kuncinya bila kosong. */
  contents: Map<string, MeetingContent>;
}

export function getCourseMeetings(courseId: string, now: number = Date.now(), include?: string): CourseMeetingsData | null {
  const course = getCourseByIdFromDb(courseId);
  if (!course) return null;
  const clock = new Date(now);
  const meetings = getMeetingsFromDb().filter((m) => m.courseId === courseId);
  const result = buildCourseMeetings({
    courseId,
    events: getEventsFromDb(course.semesterId),
    exceptions: getExceptionsFromDb(),
    meetings,
    today: localTodayStr(now),
    nowMinutes: clock.getHours() * 60 + clock.getMinutes(),
    semesterEnd: getSemestersFromDb().find((s) => s.id === course.semesterId)?.endDate,
    include,
  });

  const contents = new Map<string, MeetingContent>();
  const slot = (id: string) => {
    const found = contents.get(id) ?? { links: [], files: [], tasks: [] };
    contents.set(id, found);
    return found;
  };
  const ids = new Set(meetings.map((m) => m.id));
  for (const link of getMeetingLinksFromDb()) if (ids.has(link.meetingId)) slot(link.meetingId).links.push(link);
  for (const file of filesOfCourse(courseId)) slot(file.meetingId).files.push(file);
  for (const task of getTasksFromDb(course.semesterId)) {
    if (task.meetingId && ids.has(task.meetingId)) slot(task.meetingId).tasks.push(task);
  }
  return { course, ...result, contents };
}

/** Pertemuan dari jadwal baru punya baris di database saat pertama kali diisi. */
export function ensureMeetingInDb(item: Pick<MeetingItem, 'id' | 'courseId' | 'eventId' | 'slotDate'>): void {
  const now = Date.now();
  open()?.runSync(
    `INSERT OR IGNORE INTO meetings (id, course_id, event_id, date, is_important, created_at, updated_at)
     VALUES (?, ?, ?, ?, 0, ?, ?);`,
    [item.id, item.courseId, item.eventId ?? null, item.slotDate, now, now]
  );
}

const COLUMNS = {
  title: 'title',
  notes: 'notes',
  isImportant: 'is_important',
  doneAt: 'done_at',
  date: 'date',
} as const;

export type MeetingPatch = Partial<Record<'title' | 'notes', string>> & {
  isImportant?: boolean;
  /** `null` mencabut tanda selesai. */
  doneAt?: number | null;
  /** Hanya untuk pertemuan yang ditambah sendiri. */
  date?: string;
};

export function saveMeetingToDb(item: MeetingItem, patch: MeetingPatch): void {
  const db = open();
  if (!db) return;
  const keys = (Object.keys(patch) as (keyof MeetingPatch)[]).filter((key) => key !== 'date' || isExtraMeeting(item.id));
  const values = keys.map((key) => {
    const value = patch[key];
    if (typeof value === 'boolean') return value ? 1 : 0;
    return typeof value === 'string' ? value.trim() || null : value ?? null;
  });
  runInTransaction(() => {
    ensureMeetingInDb(item);
    db.runSync(
      `UPDATE meetings SET ${keys.map((key) => `${COLUMNS[key]} = ?, `).join('')}updated_at = ? WHERE id = ?;`,
      [...values, Date.now(), item.id]
    );
  });
}

/** Tautan dan baris file ikut terhapus; tugasnya tetap ada tanpa pertemuan. */
export function deleteMeetingInDb(meetingId: string): void {
  open()?.runSync('DELETE FROM meetings WHERE id = ?;', [meetingId]);
}

export function saveMeetingLinkToDb(item: MeetingItem, link: MeetingLink): void {
  const db = open();
  if (!db) return;
  runInTransaction(() => {
    ensureMeetingInDb(item);
    db.runSync(
      `INSERT INTO meeting_links (id, meeting_id, url, title, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET url = excluded.url, title = excluded.title;`,
      [link.id, link.meetingId, link.url, link.title ?? null, link.createdAt]
    );
  });
}

export function deleteMeetingLinkInDb(linkId: string): void {
  open()?.runSync('DELETE FROM meeting_links WHERE id = ?;', [linkId]);
}

export function insertMeetingFileToDb(item: MeetingItem, file: MeetingFile): void {
  const db = open();
  if (!db) return;
  runInTransaction(() => {
    ensureMeetingInDb(item);
    db.runSync(
      `INSERT INTO meeting_files (id, meeting_id, name, mime, size, uri, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [file.id, file.meetingId, file.name, file.mime ?? null, file.size ?? null, file.uri, file.status, file.createdAt]
    );
  });
}

/** `false` berarti barisnya sudah tidak ada (dihapus saat file masih disalin). */
export function updateMeetingFileInDb(file: MeetingFile): boolean {
  const result = open()?.runSync('UPDATE meeting_files SET size = ?, uri = ?, status = ? WHERE id = ?;', [
    file.size ?? null,
    file.uri,
    file.status,
    file.id,
  ]);
  return (result?.changes ?? 0) > 0;
}

export function deleteMeetingFileInDb(fileId: string): void {
  open()?.runSync('DELETE FROM meeting_files WHERE id = ?;', [fileId]);
}

export function getCourseFilesFromDb(courseId: string): MeetingFile[] {
  return filesOfCourse(courseId);
}

/** Dipakai saat memulihkan cadangan, di dalam transaksi pemanggil. */
export function restoreMeetingsToDb(meetings: Meeting[], links: MeetingLink[]): void {
  const db = open();
  if (!db) return;
  for (const m of meetings) {
    db.runSync(
      `INSERT INTO meetings (id, course_id, event_id, date, title, notes, is_important, done_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [m.id, m.courseId, m.eventId ?? null, m.date, m.title ?? null, m.notes ?? null, m.isImportant ? 1 : 0, m.doneAt ?? null, m.createdAt, m.updatedAt]
    );
  }
  for (const link of links) {
    db.runSync('INSERT INTO meeting_links (id, meeting_id, url, title, created_at) VALUES (?, ?, ?, ?, ?);', [
      link.id,
      link.meetingId,
      link.url,
      link.title ?? null,
      link.createdAt,
    ]);
  }
}
