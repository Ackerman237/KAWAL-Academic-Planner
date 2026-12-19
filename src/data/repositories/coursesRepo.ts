import type { Course, Event, Task } from '../../domain/types.ts';
import { overlaps } from '../../domain/conflicts.ts';
import { formatMinutesToTime } from '../../domain/time.ts';
import i18n from '../../i18n/index.ts';
import { daysShort } from '../../i18n/dateNames.ts';
import { getActiveSemesterIdFromDb } from './semestersRepo.ts';
import { getDb } from '../db/client.ts';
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


/**
 * Mengambil daftar mata kuliah dari database SQLite (atau mock fallback).
 */
export function getCoursesFromDb(semesterId?: string): Course[] {
  const targetSemesterId = semesterId ?? getActiveSemesterIdFromDb();
  const db = getDb();
  if (!db) {
    return targetSemesterId ? MOCK_COURSES.filter((c) => c.semesterId === targetSemesterId) : MOCK_COURSES;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Menyimpan mata kuliah baru ke dalam database SQLite.
 */
export function insertCourseToDb(course: Course): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    insertCourseRow(expoDb, course);
  } catch (err) {
    console.error('Failed to insert course to SQLite:', err);
    throw err;
  }
}

/**
 * Menyimpan mata kuliah + jadwal pertamanya dalam SATU transaksi.
 * Jika insert jadwal gagal, mata kuliah ikut di-rollback (tidak ada data yatim).
 */
export function insertCourseWithScheduleToDb(course: Course, event?: Event): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    expoDb.execSync('BEGIN IMMEDIATE;');
    try {
      insertCourseRow(expoDb, course);
      if (event) {
        insertEventRow(expoDb, event);
      }
      expoDb.execSync('COMMIT;');
    } catch (err) {
      try {
        expoDb.execSync('ROLLBACK;');
      } catch {
        // Transaksi sudah tidak valid — error asli tetap dilempar di bawah.
      }
      throw err;
    }
  } catch (err) {
    console.error('Failed to insert course with schedule to SQLite:', err);
    throw err;
  }
}

/**
 * Soft delete mata kuliah di dalam database SQLite.
 */
export function deleteCourseInDb(courseId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    expoDb.runSync(
      `UPDATE courses SET deleted_at = ?, updated_at = ? WHERE id = ?;`,
      [now, now, courseId]
    );
    // Hapus seluruh tugas terkait dari tampilan awal & pindahkan ke arsip
    expoDb.runSync(
      `UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE course_id = ? AND deleted_at IS NULL;`,
      [now, now, courseId]
    );
    // Hapus seluruh jadwal kalender terkait
    expoDb.runSync(
      `UPDATE events SET deleted_at = ?, updated_at = ? WHERE course_id = ? AND deleted_at IS NULL;`,
      [now, now, courseId]
    );
  } catch (err) {
    console.error('Failed to delete course in SQLite:', err);
    throw err;
  }
}

/**
 * Filter mata kuliah aktif untuk satu semester (belum dihapus), terurut sortOrder ASC.
 */
export function filterActiveCourses(courses: Course[], semesterId: string): Course[] {
  return courses
    .filter((c) => c.semesterId === semesterId && !c.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Membuat Map pencarian cepat O(1) berdasarkan CourseId.
 * Mencegah loop N+1 saat memetakan relasi ke jadwal atau tugas.
 */
export function createCourseMap(courses: Course[]): Map<string, Course> {
  const map = new Map<string, Course>();
  for (const c of courses) {
    map.set(c.id, c);
  }
  return map;
}

/**
 * Bulk Orchestrator untuk Layar Mata Kuliah.
 * Menggabungkan informasi SKS, jadwal gabungan mingguan, dan jumlah tugas aktif
 * tanpa loop query N+1.
 */
export function buildCoursesViewData(params: {
  allCourses: Course[];
  allEvents: Event[];
  allTasks: Task[];
  semesterId: string;
}): CoursesViewData {
  const { allCourses, allEvents, allTasks, semesterId } = params;

  const activeCourses = filterActiveCourses(allCourses, semesterId);

  // Group events by courseId
  const eventsByCourse = new Map<string, Event[]>();
  for (const e of allEvents) {
    if (!e.courseId || e.deletedAt) continue;
    const list = eventsByCourse.get(e.courseId);
    if (list) {
      list.push(e);
    } else {
      eventsByCourse.set(e.courseId, [e]);
    }
  }

  // Count active tasks by courseId
  const taskCountByCourse = new Map<string, number>();
  for (const t of allTasks) {
    if (!t.courseId || t.status === 'DONE' || t.deletedAt) continue;
    taskCountByCourse.set(
      t.courseId,
      (taskCountByCourse.get(t.courseId) ?? 0) + 1
    );
  }

  // Deteksi bentrok jadwal mingguan antar mata kuliah dalam semester aktif
  const activeCourseIds = new Set(activeCourses.map((c) => c.id));
  const weeklyEvents = allEvents.filter(
    (e) =>
      e.courseId &&
      activeCourseIds.has(e.courseId) &&
      e.repeat === 'WEEKLY' &&
      e.weekday &&
      !e.deletedAt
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

    // Format schedule summary (e.g. "Sen 07:30 - 09:10 · Kam 10:00 - 11:40")
    const scheduleParts: string[] = [];
    // Ruang diambil dari jadwal, BUKAN dari nama kelas. Bila ruang sama persis dengan
    // nama kelas (sudah tampil di chip kartu), jangan ditampilkan dua kali.
    let primaryRoom: string | undefined;

    for (const ev of courseEvents) {
      if (ev.weekday) {
        const dayName = daysShort()[ev.weekday - 1] ?? '';
        const timeRange = `${formatMinutesToTime(ev.startMin)} - ${formatMinutesToTime(ev.endMin)}`;
        scheduleParts.push(`${dayName} ${timeRange}`);
      }
      if (ev.room && !primaryRoom && ev.room !== c.className) {
        primaryRoom = ev.room;
      }
    }

    const scheduleSummary =
      scheduleParts.length > 0 ? scheduleParts.join(' · ') : i18n.t('courses.scheduleUnset');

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
