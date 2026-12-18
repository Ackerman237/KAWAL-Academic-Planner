import type { Semester } from '../../domain/types.ts';
import { sortSemestersByDisplayOrder } from '../../domain/semesterOrder.ts';
import { getDb } from '../db/client.ts';

/** Kolom yang ditulis saat menyimpan semester, dengan upsert per-PK. */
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

/**
 * Event kuliah menyalin `valid_until` dari periode semester saat dibuat, jadi
 * batas akhirnya harus ikut digeser saat periode semester diperbarui —
 * kalau tidak, Kalender tetap memakai tanggal lama tanpa terlihat.
 */
export const SEMESTER_EVENT_PERIOD_SYNC_SQL =
  'UPDATE events SET valid_until = ?, updated_at = ? WHERE semester_id = ? AND course_id IS NOT NULL;';

export type SqlParam = string | number | null;
export type SqlRunner = (sql: string, params: SqlParam[]) => void;

/**
 * Urutan tulis semester baru: selalu masuk sebagai non-aktif lebih dulu, baru
 * diaktifkan. Wajib begitu karena `ux_semesters_one_active` hanya mengizinkan
 * satu baris `is_active = 1`; menulis langsung `is_active = 1` akan memicu
 * konflik indeks dan (pada `INSERT OR REPLACE`) menghapus semester lama.
 */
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

/**
 * Mengambil seluruh semester dari SQLite lokal.
 * Fallback [] ketika DB tidak siap (test runner / native belum termuat).
 */
export function getSemestersFromDb(): Semester[] {
  const db = getDb();
  if (!db) return [];

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Menyimpan semester ke SQLite (upsert per-id), dipakai saat restore backup.
 * Sengaja TIDAK memakai `INSERT OR REPLACE`: REPLACE menghapus baris yang
 * bentrok lebih dulu, sehingga menabrak FK `ON DELETE RESTRICT` dari
 * courses/events/tasks (dan bisa menghapus data tanpa error).
 */
export function upsertSemesterToDb(semester: Semester): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Membuat semester baru dan (opsional) langsung mengaktifkannya dalam satu
 * transaksi, sehingga tidak pernah ada state "tersimpan tapi tidak aktif".
 */
export function createSemesterInDb(semester: Semester, makeActive: boolean): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Menjadikan semester tertentu sebagai satu-satunya semester aktif.
 */
export function setActiveSemesterInDb(semesterId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Memperbarui periode semester dan menyamakan batas akhir event kuliahnya
 * dalam satu transaksi, sehingga Kalender ikut bergeser.
 */
export function updateSemesterPeriodInDb(
  semesterId: string,
  startDate: string,
  endDate: string
): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    const now = Date.now();
    expoDb.withTransactionSync(() => {
      expoDb.runSync(SEMESTER_PERIOD_UPDATE_SQL, [startDate, endDate, now, semesterId]);
      expoDb.runSync(SEMESTER_EVENT_PERIOD_SYNC_SQL, [endDate, now, semesterId]);
    });
  } catch (err) {
    console.error('Failed to update semester period in SQLite:', err);
    throw err;
  }
}

/**
 * Mengambil ID semester aktif dari database SQLite.
 * Fallback ke semester pertama yang aktif, atau semester pertama yang tersedia, atau 'sem-5'.
 */
export function getActiveSemesterIdFromDb(): string {
  const sems = getSemestersFromDb();
  if (sems.length === 0) return 'sem-5';
  const active = sems.find((s) => s.isActive);
  return active ? active.id : (sems[0]?.id ?? 'sem-5');
}

/**
 * Mengambil statistik jumlah mata kuliah dan tugas pada suatu semester.
 */
export function getSemesterStats(semesterId: string): { courseCount: number; taskCount: number } {
  const db = getDb();
  if (!db) return { courseCount: 0, taskCount: 0 };

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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

/**
 * Menghapus semester beserta data mata kuliah, jadwal, dan tugas terkait.
 */
export function deleteSemesterFromDb(semesterId: string): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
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
