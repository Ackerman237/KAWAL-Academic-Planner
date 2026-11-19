import type { Semester } from '../../domain/types.ts';
import { getDb } from '../db/client.ts';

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

    return rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      startDate: r.start_date ?? undefined,
      endDate: r.end_date ?? undefined,
      isActive: r.is_active === 1,
      archivedAt: r.archived_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  } catch (err) {
    console.error('Failed to load semesters from SQLite:', err);
    return [];
  }
}

/**
 * Menyimpan semester ke SQLite (upsert), dipakai saat restore backup.
 */
export function upsertSemesterToDb(semester: Semester): void {
  const db = getDb();
  if (!db) return;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');
    expoDb.runSync(
      `INSERT OR REPLACE INTO semesters (id, name, start_date, end_date, is_active, archived_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        semester.id,
        semester.name,
        semester.startDate ?? null,
        semester.endDate ?? null,
        semester.isActive ? 1 : 0,
        semester.archivedAt ?? null,
        semester.createdAt,
        semester.updatedAt,
      ]
    );
  } catch (err) {
    console.error('Failed to upsert semester to SQLite:', err);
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
      expoDb.runSync(`UPDATE semesters SET is_active = 0, updated_at = ?;`, [now]);
      expoDb.runSync(`UPDATE semesters SET is_active = 1, updated_at = ? WHERE id = ?;`, [now, semesterId]);
    });
  } catch (err) {
    console.error('Failed to set active semester in SQLite:', err);
    throw err;
  }
}
