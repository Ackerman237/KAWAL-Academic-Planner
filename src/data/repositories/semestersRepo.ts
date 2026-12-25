import type { Semester } from '../../domain/types.ts';
import { sortSemestersByDisplayOrder } from '../../domain/semesterOrder.ts';
import { alignValidFrom } from '../../domain/semesterPeriod.ts';
import { localTodayStr } from '../../domain/time.ts';
import { getDb } from '../db/client.ts';

export const SEMESTER_UPSERT_SQL = `
  INSERT INTO semesters (id, name, start_date, end_date, is_active, archived_at, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    start_date = excluded.start_date,
    end_date = excluded.end_date,
    is_active = excluded.is_active,
    archived_at = excluded.archived_at,
    updated_at = excluded.updated_at;
`;

export const SEMESTER_DEACTIVATE_ALL_SQL =
  'UPDATE semesters SET is_active = 0, updated_at = ? WHERE is_active = 1;';

export const SEMESTER_ACTIVATE_SQL =
  'UPDATE semesters SET is_active = 1, updated_at = ? WHERE id = ?;';

export const SEMESTER_PERIOD_UPDATE_SQL =
  'UPDATE semesters SET start_date = ?, end_date = ?, updated_at = ? WHERE id = ?;';

// Jadwal lama yang sudah diganti lewat "Ubah jadwal" (id penggantinya `<akar>@<tanggal>`)
// tidak boleh ikut digeser, supaya tidak hidup lagi.
const NOT_REPLACED_SQL = `NOT EXISTS (SELECT 1 FROM events AS newer WHERE newer.deleted_at IS NULL
  AND instr(newer.id, '@') > 0
  AND substr(newer.id, 1, instr(newer.id, '@') - 1) =
    CASE WHEN instr(events.id, '@') > 0 THEN substr(events.id, 1, instr(events.id, '@') - 1) ELSE events.id END
  AND substr(newer.id, instr(newer.id, '@') + 1) >
    CASE WHEN instr(events.id, '@') > 0 THEN substr(events.id, instr(events.id, '@') + 1) ELSE '' END)`;

export const SEMESTER_EVENT_PERIOD_SYNC_SQL =
  `UPDATE events SET valid_until = ?, updated_at = ? WHERE semester_id = ? AND course_id IS NOT NULL AND ${NOT_REPLACED_SQL};`;

export const SEMESTER_WEEKLY_EVENTS_SQL =
  `SELECT id, valid_from, interval_weeks FROM events WHERE semester_id = ? AND course_id IS NOT NULL AND repeat = 'WEEKLY' AND valid_from IS NOT NULL AND ${NOT_REPLACED_SQL};`;

export const EVENT_VALID_FROM_UPDATE_SQL =
  'UPDATE events SET valid_from = ?, updated_at = ? WHERE id = ?;';

export type SqlParam = string | number | null;
export type SqlRunner = (sql: string, params: SqlParam[]) => void;

export function applySemesterCreate(
  run: SqlRunner,
  semester: Semester,
  makeActive: boolean
): void {
  const now = semester.updatedAt || Date.now();

  run(SEMESTER_UPSERT_SQL, [
    semester.id,
    semester.name,
    semester.startDate ?? null,
    semester.endDate ?? null,
    0,
    semester.archivedAt ?? null,
    semester.createdAt,
    now,
  ]);

  if (makeActive) {
    run(SEMESTER_DEACTIVATE_ALL_SQL, [now]);
    run(SEMESTER_ACTIVATE_SQL, [now, semester.id]);
  }
}

export function getSemestersFromDb(): Semester[] {
  const db = getDb();
  if (!db) return [];

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const rows = expoDb.getAllSync(
      'SELECT * FROM semesters ORDER BY created_at ASC;'
    ) as any[];

    if (!rows) return [];

    return sortSemestersByDisplayOrder(
      rows.map((r: any) => ({
        id: r.id,
        name: r.name,
        startDate: r.start_date ?? undefined,
        endDate: r.end_date ?? undefined,
        isActive: r.is_active === 1,
        archivedAt: r.archived_at ?? undefined,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }))
    );
  } catch (err) {
    console.error('Failed to load semesters from SQLite:', err);
    return [];
  }
}

export function upsertSemesterToDb(semester: Semester): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(SEMESTER_UPSERT_SQL, [
      semester.id,
      semester.name,
      semester.startDate ?? null,
      semester.endDate ?? null,
      semester.isActive ? 1 : 0,
      semester.archivedAt ?? null,
      semester.createdAt,
      semester.updatedAt,
    ]);
  } catch (err) {
    console.error('Failed to upsert semester to SQLite:', err);
    throw err;
  }
}

export function createSemesterInDb(semester: Semester, makeActive: boolean): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.withTransactionSync(() => {
      applySemesterCreate(
        (sql: string, params: SqlParam[]) => expoDb.runSync(sql, params),
        semester,
        makeActive
      );
    });
  } catch (err) {
    console.error('Failed to create semester in SQLite:', err);
    throw err;
  }
}

export function setActiveSemesterInDb(semesterId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    expoDb.withTransactionSync(() => {
      expoDb.runSync(SEMESTER_DEACTIVATE_ALL_SQL, [now]);
      expoDb.runSync(SEMESTER_ACTIVATE_SQL, [now, semesterId]);
    });
  } catch (err) {
    console.error('Failed to set active semester in SQLite:', err);
    throw err;
  }
}

export function updateSemesterPeriodInDb(
  semesterId: string,
  startDate: string | undefined,
  endDate: string | undefined
): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    const today = localTodayStr(now);
    expoDb.withTransactionSync(() => {
      expoDb.runSync(SEMESTER_PERIOD_UPDATE_SQL, [startDate ?? null, endDate ?? null, now, semesterId]);
      expoDb.runSync(SEMESTER_EVENT_PERIOD_SYNC_SQL, [endDate ?? null, now, semesterId]);
      const rows = expoDb.getAllSync(SEMESTER_WEEKLY_EVENTS_SQL, [semesterId]) as any[];
      for (const row of rows) {
        const validFrom = alignValidFrom(row.valid_from, startDate, row.interval_weeks, today);
        if (validFrom !== row.valid_from) {
          expoDb.runSync(EVENT_VALID_FROM_UPDATE_SQL, [validFrom, now, row.id]);
        }
      }
    });
  } catch (err) {
    console.error('Failed to update semester period in SQLite:', err);
    throw err;
  }
}

export function getActiveSemesterIdFromDb(): string {
  const sems = getSemestersFromDb();
  if (sems.length === 0) return 'sem-5';
  const active = sems.find((s) => s.isActive);
  return active ? active.id : (sems[0]?.id ?? 'sem-5');
}

export function getSemesterStats(semesterId: string): { courseCount: number; taskCount: number } {
  const db = getDb();
  if (!db) return { courseCount: 0, taskCount: 0 };

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const courseRow = expoDb.getFirstSync(
      `SELECT COUNT(*) as cnt FROM courses WHERE semester_id = ? AND deleted_at IS NULL;`,
      [semesterId]
    ) as any;
    const taskRow = expoDb.getFirstSync(
      `SELECT COUNT(*) as cnt FROM tasks WHERE semester_id = ? AND deleted_at IS NULL;`,
      [semesterId]
    ) as any;

    return {
      courseCount: courseRow?.cnt ?? 0,
      taskCount: taskRow?.cnt ?? 0,
    };
  } catch {
    return { courseCount: 0, taskCount: 0 };
  }
}

export function deleteSemesterFromDb(semesterId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.withTransactionSync(() => {
      expoDb.runSync(`DELETE FROM tasks WHERE semester_id = ?;`, [semesterId]);
      expoDb.runSync(`DELETE FROM events WHERE semester_id = ?;`, [semesterId]);
      expoDb.runSync(`DELETE FROM courses WHERE semester_id = ?;`, [semesterId]);
      expoDb.runSync(`DELETE FROM semesters WHERE id = ?;`, [semesterId]);
    });
  } catch (err) {
    console.error('Failed to delete semester from SQLite:', err);
    throw err;
  }
}
