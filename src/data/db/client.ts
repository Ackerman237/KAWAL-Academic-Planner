import * as schema from './schema.ts';
import { SQLITE_PRAGMAS } from './pragmas.ts';
import { CREATE_TABLES_SQL } from './init.ts';
import {
  MOCK_SEMESTER,
  MOCK_COURSES,
  MOCK_EVENTS,
  MOCK_EXCEPTIONS,
  MOCK_TASKS,
} from '../mockData.ts';

const DB_NAME = 'app.db';

export type AppDatabase = any;

let dbInstance: AppDatabase | null = null;
let isInitialized = false;

/**
 * Versi skema database (PRAGMA user_version).
 * Naikkan + tambahkan blok migrasi di bawah setiap perubahan DDL.
 * v1: 7 tabel inti + indeks (CREATE_TABLES_SQL)
 * v2: tasks.prev_status (status sebelum DONE, untuk un-toggle)
 * v3: events.category (kategori aktivitas pribadi)
 * v4: tasks.series_id (grup seri tugas mingguan berulang)
 */
export const SCHEMA_VERSION = 4;

/**
 * Menginisialisasi koneksi SQLite lokal, menerapkan PRAGMA, membuat tabel,
 * menjalankan migrasi inkremental, dan seeding data awal jika database kosong.
 */
export function getDb(): AppDatabase | null {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { drizzle } = require('drizzle-orm/expo-sqlite');

    const expoDb = openDatabaseSync(DB_NAME);

    if (!isInitialized) {
      // 1. Terapkan PRAGMAs performa & integritas
      for (const pragma of SQLITE_PRAGMAS) {
        expoDb.execSync(pragma);
      }

      // 2. DDL + migrasi + seed dalam SATU transaksi agar tidak ada state setengah jadi
      const versionRow = expoDb.getFirstSync('PRAGMA user_version;') as
        | { user_version: number }
        | null;
      const userVersion = versionRow?.user_version ?? 0;

      expoDb.execSync('BEGIN IMMEDIATE;');
      try {
        if (userVersion < 1) {
          expoDb.execSync(CREATE_TABLES_SQL);
        }

        if (userVersion < 2) {
          try {
            expoDb.execSync('ALTER TABLE tasks ADD COLUMN prev_status TEXT;');
          } catch (migrateErr) {
            // Kolom sudah ada (mis. DB dibuat lewat jalur lain) — aman diabaikan
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        if (userVersion < 3) {
          try {
            expoDb.execSync('ALTER TABLE events ADD COLUMN category TEXT;');
          } catch (migrateErr) {
            // Kolom sudah ada (mis. DB dibuat lewat jalur lain) — aman diabaikan
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        if (userVersion < 4) {
          try {
            expoDb.execSync('ALTER TABLE tasks ADD COLUMN series_id TEXT;');
          } catch (migrateErr) {
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        // 3. Seed data awal hanya untuk database kosong (fresh install)
        if (userVersion < 1) {
          const countResult = expoDb.getFirstSync(
            'SELECT COUNT(*) as count FROM semesters;'
          ) as { count: number } | null;

          if (!countResult || countResult.count === 0) {
            seedInitialData(expoDb);
          }
        }

        expoDb.execSync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
        expoDb.execSync('COMMIT;');
      } catch (txErr) {
        try {
          expoDb.execSync('ROLLBACK;');
        } catch {
          // transaksi sudah tidak valid
        }
        throw txErr;
      }

      isInitialized = true;
    }

    dbInstance = drizzle(expoDb, { schema });
    return dbInstance;
  } catch (err) {
    // Fallback aman untuk lingkungan Node test runner.
    // Di production, ini berarti SQLite gagal init — wajib terlihat di log.
    console.error('Failed to initialize SQLite (falling back to mock mode):', err);
    return null;
  }
}

let txDepth = 0;

/**
 * Menjalankan `fn` dalam satu transaksi SQLite: semua tulisan tersimpan
 * atau tidak sama sekali. Aman dipanggil bersarang (hanya lapisan terluar
 * yang BEGIN/COMMIT). Tanpa database (mode mock), `fn` dijalankan biasa.
 */
export function runInTransaction<T>(fn: () => T): T {
  if (!getDb()) return fn();

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { openDatabaseSync } = require('expo-sqlite');
  const expoDb = openDatabaseSync(DB_NAME);

  if (txDepth > 0) {
    txDepth++;
    try {
      return fn();
    } finally {
      txDepth--;
    }
  }

  expoDb.execSync('BEGIN IMMEDIATE;');
  txDepth = 1;
  try {
    const result = fn();
    expoDb.execSync('COMMIT;');
    return result;
  } catch (err) {
    try {
      expoDb.execSync('ROLLBACK;');
    } catch {
      // transaksi sudah tidak valid
    }
    throw err;
  } finally {
    txDepth = 0;
  }
}

/**
 * Seeding data awal semester 5 dari mock dataset ke SQLite riil.
 */
function seedInitialData(expoDb: any) {
  const now = Date.now();

  // 1. Insert Semester
  expoDb.runSync(
    `INSERT INTO semesters (id, name, start_date, end_date, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      MOCK_SEMESTER.id,
      MOCK_SEMESTER.name,
      MOCK_SEMESTER.startDate ?? null,
      MOCK_SEMESTER.endDate ?? null,
      MOCK_SEMESTER.isActive ? 1 : 0,
      now,
      now,
    ]
  );

  // 2. Insert Courses
  for (const c of MOCK_COURSES) {
    expoDb.runSync(
      `INSERT INTO courses (id, semester_id, name, code, lecturer, class_name, credits, color_key, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        c.id,
        c.semesterId,
        c.name,
        c.code ?? null,
        c.lecturer ?? null,
        c.className ?? null,
        c.credits,
        c.colorKey,
        c.sortOrder,
        now,
        now,
      ]
    );
  }

  // 3. Insert Events
  for (const e of MOCK_EVENTS) {
    expoDb.runSync(
      `INSERT INTO events (id, semester_id, course_id, kind, title, room, notes, repeat, weekday, interval_weeks, date, valid_from, valid_until, start_min, end_min, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        e.id,
        e.semesterId,
        e.courseId ?? null,
        e.kind,
        e.title,
        e.room ?? null,
        e.notes ?? null,
        e.repeat,
        e.weekday ?? null,
        e.intervalWeeks,
        e.date ?? null,
        e.validFrom ?? null,
        e.validUntil ?? null,
        e.startMin,
        e.endMin,
        now,
        now,
      ]
    );
  }

  // 4. Insert Exceptions
  for (const exc of MOCK_EXCEPTIONS) {
    expoDb.runSync(
      `INSERT INTO event_exceptions (id, event_id, date, type, new_date, new_start_min, new_end_min, new_room, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        exc.id,
        exc.eventId,
        exc.date,
        exc.type,
        exc.newDate ?? null,
        exc.newStartMin ?? null,
        exc.newEndMin ?? null,
        exc.newRoom ?? null,
        exc.note ?? null,
        now,
      ]
    );
  }

  // 5. Insert Tasks
  for (const t of MOCK_TASKS) {
    expoDb.runSync(
      `INSERT INTO tasks (id, semester_id, course_id, title, notes, type, due_at, due_has_time, priority, status, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        t.id,
        t.semesterId,
        t.courseId ?? null,
        t.title,
        t.notes ?? null,
        t.type,
        t.dueAt,
        t.dueHasTime ? 1 : 0,
        t.priority,
        t.status,
        t.completedAt ?? null,
        now,
        now,
      ]
    );
  }
}
