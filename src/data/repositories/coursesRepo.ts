import type { Course, Event, Task } from '../../domain/types.ts';
import { overlaps } from '../../domain/conflicts.ts';
import { currentEvents } from '../../domain/scheduleEdit.ts';
import { isScheduleDone } from '../../domain/scheduleActive.ts';
import { formatMinutesToTime, localTodayStr } from '../../domain/time.ts';
import i18n from '../../i18n/index.ts';
import { daysShort } from '../../i18n/dateNames.ts';
import { getActiveSemesterIdFromDb } from './semestersRepo.ts';
import { getDb, runInTransaction } from '../db/client.ts';
import { MOCK_COURSES } from '../mockData.ts';

export interface EnrichedCourseItem extends Course {
  activeTaskCount: number;
  scheduleSummary: string;
  room?: string;
  isConflicted: boolean;
}

export interface CoursesViewData {
  totalCourses: number;
  totalCredits: number;
  conflictCount: number;
  conflictSummary: string;
  firstConflictWeekday?: number;
  courses: EnrichedCourseItem[];
}

export function getCoursesFromDb(semesterId?: string): Course[] {
  const targetSemesterId = semesterId ?? getActiveSemesterIdFromDb();
  const db = getDb();
  if (!db) {
    return targetSemesterId ? MOCK_COURSES.filter((c) => c.semesterId === targetSemesterId) : MOCK_COURSES;
  }

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      `SELECT * FROM courses WHERE semester_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC;`,
      [targetSemesterId]
    ) as any[];

    if (!rows || rows.length === 0) return [];

    return rows.map((r: any) => ({
      id: r.id,
      semesterId: r.semester_id,
      name: r.name,
      code: r.code ?? undefined,
      lecturer: r.lecturer ?? undefined,
      className: r.class_name ?? undefined,
      credits: r.credits,
      colorKey: r.color_key,
      sortOrder: r.sort_order,
      deletedAt: r.deleted_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (err) {
    console.error('Failed to load courses from SQLite:', err);
    return [];
  }
}

function insertCourseRow(expoDb: any, course: Course): void {
  expoDb.runSync(
    `INSERT INTO courses (id, semester_id, name, code, lecturer, class_name, credits, color_key, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      course.id,
      course.semesterId,
      course.name,
      course.code ?? null,
      course.lecturer ?? null,
      course.className ?? null,
      course.credits,
      course.colorKey,
      course.sortOrder,
      course.createdAt,
      course.updatedAt,
    ]
  );
}

function insertEventRow(expoDb: any, event: Event): void {
  expoDb.runSync(
    `INSERT INTO events (id, semester_id, course_id, kind, category, title, room, notes, repeat, weekday, interval_weeks, date, valid_from, valid_until, start_min, end_min, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      event.id,
      event.semesterId,
      event.courseId ?? null,
      event.kind,
      event.category ?? null,
      event.title,
      event.room ?? null,
      event.notes ?? null,
      event.repeat,
      event.weekday ?? null,
      event.intervalWeeks,
      event.date ?? null,
      event.validFrom ?? null,
      event.validUntil ?? null,
      event.startMin,
      event.endMin,
      event.createdAt,
      event.updatedAt,
    ]
  );
}

export function insertCourseToDb(course: Course): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    insertCourseRow(expoDb, course);
  } catch (err) {
    console.error('Failed to insert course to SQLite:', err);
    throw err;
  }
}

export function insertCourseWithScheduleToDb(course: Course, events: Event[] = []): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    expoDb.execSync('BEGIN IMMEDIATE;');
    try {
      insertCourseRow(expoDb, course);
      events.forEach((event) => insertEventRow(expoDb, event));
      expoDb.execSync('COMMIT;');
    } catch (err) {
      try {
        expoDb.execSync('ROLLBACK;');
      } catch {
      }
      throw err;
    }
  } catch (err) {
    console.error('Failed to insert course with schedule to SQLite:', err);
    throw err;
  }
}

/**
 * Simpan "Ubah mata kuliah". Judul jadwal dan pengingat yang menyalin nama lama ikut diganti.
 * `events` adalah jadwal mingguan tambahan dari sakelar di form.
 */
export function updateCourseInDb(course: Course, previous: Course, events: Event[] = []): void {
  const db = getDb();
  if (!db) return;

  const { openDatabaseSync } = require('expo-sqlite');
  const expoDb = openDatabaseSync('app.db');
  runInTransaction(() => {
    expoDb.runSync(
      `UPDATE courses SET name = ?, code = ?, lecturer = ?, class_name = ?, credits = ?, updated_at = ? WHERE id = ?;`,
      [
        course.name,
        course.code ?? null,
        course.lecturer ?? null,
        course.className ?? null,
        course.credits,
        course.updatedAt,
        course.id,
      ]
    );
    if (course.name !== previous.name) {
      expoDb.runSync(
        `UPDATE reminders SET title = ?, updated_at = ? WHERE title = ? AND event_id IN (SELECT id FROM events WHERE course_id = ?);`,
        [course.name, course.updatedAt, previous.name, course.id]
      );
      expoDb.runSync(
        `UPDATE events SET title = ?, updated_at = ? WHERE course_id = ? AND title = ?;`,
        [course.name, course.updatedAt, course.id, previous.name]
      );
    }
    if ((course.className ?? null) !== (previous.className ?? null)) {
      // Hanya kuliah yang masih memakai ruang lama; ruang yang diatur sendiri tetap.
      expoDb.runSync(
        `UPDATE events SET room = ?, updated_at = ? WHERE course_id = ? AND kind = 'LECTURE' AND room IS ? AND deleted_at IS NULL;`,
        [course.className ?? null, course.updatedAt, course.id, previous.className ?? null]
      );
    }
    events.forEach((event) => insertEventRow(expoDb, event));
  });
}

export function deleteCourseInDb(courseId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    expoDb.runSync(
      `UPDATE courses SET deleted_at = ?, updated_at = ? WHERE id = ?;`,
      [now, now, courseId]
    );
    expoDb.runSync(
      `UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE course_id = ? AND deleted_at IS NULL;`,
      [now, now, courseId]
    );
    expoDb.runSync(
      `UPDATE events SET deleted_at = ?, updated_at = ? WHERE course_id = ? AND deleted_at IS NULL;`,
      [now, now, courseId]
    );
  } catch (err) {
    console.error('Failed to delete course in SQLite:', err);
    throw err;
  }
}

/** Baris keterangan "IF2101 · Kelas A · 3 SKS" di kartu dan detail mata kuliah. */
export function formatCourseInfo(course: Pick<Course, 'code' | 'className' | 'credits'>): string {
  return [course.code, course.className, i18n.t('courses.sks', { count: course.credits })]
    .filter(Boolean)
    .join(' · ');
}

/** Mata kuliah dari periode mana pun (detail juga dibuka dari periode lama). */
export function getCourseByIdFromDb(courseId: string): Course | undefined {
  const db = getDb();
  if (!db) return MOCK_COURSES.find((c) => c.id === courseId);

  const { openDatabaseSync } = require('expo-sqlite');
  const row = openDatabaseSync('app.db').getFirstSync(
    'SELECT semester_id FROM courses WHERE id = ? AND deleted_at IS NULL;',
    [courseId]
  ) as { semester_id: string } | null;
  return row ? getCoursesFromDb(row.semester_id).find((c) => c.id === courseId) : undefined;
}

export function filterActiveCourses(courses: Course[], semesterId: string): Course[] {
  return courses
    .filter((c) => c.semesterId === semesterId && !c.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function createCourseMap(courses: Course[]): Map<string, Course> {
  const map = new Map<string, Course>();
  for (const c of courses) {
    map.set(c.id, c);
  }
  return map;
}

export function buildCoursesViewData(params: {
  allCourses: Course[];
  allEvents: Event[];
  allTasks: Task[];
  semesterId: string;
  semesterEnd?: string;
  today?: string;
}): CoursesViewData {
  const { allCourses, allEvents, allTasks, semesterId, semesterEnd, today = localTodayStr(Date.now()) } = params;

  const activeCourses = filterActiveCourses(allCourses, semesterId);

  const eventsByCourse = new Map<string, Event[]>();
  // Jadwal yang ditandai selesai tidak ikut diringkas atau dianggap bentrok.
  const current = currentEvents(allEvents);
  const events = current.filter((e) => !isScheduleDone(e, semesterEnd, today));
  const scheduledCourseIds = new Set(current.map((e) => e.courseId));
  for (const e of events) {
    if (!e.courseId) continue;
    const list = eventsByCourse.get(e.courseId);
    if (list) {
      list.push(e);
    } else {
      eventsByCourse.set(e.courseId, [e]);
    }
  }

  const taskCountByCourse = new Map<string, number>();
  for (const t of allTasks) {
    if (!t.courseId || t.status === 'DONE' || t.deletedAt) continue;
    taskCountByCourse.set(
      t.courseId,
      (taskCountByCourse.get(t.courseId) ?? 0) + 1
    );
  }

  const activeCourseIds = new Set(activeCourses.map((c) => c.id));
  const weeklyEvents = events.filter(
    (e) => e.courseId && activeCourseIds.has(e.courseId) && e.repeat === 'WEEKLY' && e.weekday
  );
  const conflictedCourseIds = new Set<string>();
  const summaryParts: string[] = [];
  let firstConflictWeekday: number | undefined;

  for (let i = 0; i < weeklyEvents.length; i++) {
    for (let j = i + 1; j < weeklyEvents.length; j++) {
      const a = weeklyEvents[i]!;
      const b = weeklyEvents[j]!;
      if (a.courseId === b.courseId || a.weekday !== b.weekday) continue;
      if (overlaps({ startMin: a.startMin, endMin: a.endMin }, { startMin: b.startMin, endMin: b.endMin })) {
        conflictedCourseIds.add(a.courseId!);
        conflictedCourseIds.add(b.courseId!);
        if (summaryParts.length === 0) {
          firstConflictWeekday = a.weekday;
          const dayName = daysShort()[(a.weekday ?? 1) - 1] ?? '';
          const overlapStart = Math.max(a.startMin, b.startMin);
          summaryParts.push(`${dayName} ${formatMinutesToTime(overlapStart)} · ${a.title} & ${b.title}`);
        }
      }
    }
  }

  let totalCredits = 0;
  const enrichedCourses: EnrichedCourseItem[] = [];

  for (const c of activeCourses) {
    totalCredits += c.credits;
    const courseEvents = (eventsByCourse.get(c.id) ?? []).sort((a, b) => {
      const dayA = a.weekday ?? 8;
      const dayB = b.weekday ?? 8;
      return dayA - dayB || a.startMin - b.startMin;
    });

    const activeTaskCount = taskCountByCourse.get(c.id) ?? 0;

    const scheduleParts: string[] = [];
    let primaryRoom: string | undefined;

    for (const ev of courseEvents) {
      if (ev.weekday) {
        const dayName = daysShort()[ev.weekday - 1] ?? '';
        const timeRange = `${formatMinutesToTime(ev.startMin)} – ${formatMinutesToTime(ev.endMin)}`;
        scheduleParts.push(`${dayName} ${timeRange}`);
      }
      // Ruang ujian atau praktikum bukan ruang kelasnya.
      if (ev.kind === 'LECTURE' && ev.room && !primaryRoom && ev.room !== c.className) {
        primaryRoom = ev.room;
      }
    }

    const scheduleSummary =
      scheduleParts.length > 0
        ? scheduleParts.join(' · ')
        : i18n.t(courseEvents.length === 0 && scheduledCourseIds.has(c.id) ? 'courses.scheduleDone' : 'courses.scheduleUnset');

    enrichedCourses.push({
      ...c,
      activeTaskCount,
      scheduleSummary,
      room: primaryRoom,
      isConflicted: conflictedCourseIds.has(c.id),
    });
  }

  return {
    totalCourses: activeCourses.length,
    totalCredits,
    conflictCount: conflictedCourseIds.size,
    conflictSummary: summaryParts[0] ?? '',
    firstConflictWeekday,
    courses: enrichedCourses,
  };
}
