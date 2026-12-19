import * as schema from './schema.ts';
import { SQLITE_PRAGMAS } from './pragmas.ts';
import { CREATE_TABLES_SQL } from './init.ts';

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
 * v5: bersihkan tanggal periode semester (fitur dihapus)
 */
export const SCHEMA_VERSION = 5;

/**
 * Menginisialisasi koneksi SQLite lokal, menerapkan PRAGMA, membuat tabel,
 * menjalankan migrasi inkremental, dan menjalankan migrasi (database baru dibiarkan kosong).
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

      // 2. DDL + migrasi dalam SATU transaksi agar tidak ada state setengah jadi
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
            // Kolom sudah ada (mis. DB dibuat lewat jalur lain) â€” aman diabaikan
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        if (userVersion < 3) {
          try {
            expoDb.execSync('ALTER TABLE events ADD COLUMN category TEXT;');
          } catch (migrateErr) {
            // Kolom sudah ada (mis. DB dibuat lewat jalur lain) â€” aman diabaikan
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

        if (userVersion < 5) {
          // Periode semester dihapus dari aplikasi: bersihkan tanggal lama dan
          // batas akhir jadwal kuliah yang disalin darinya, agar jadwal tidak
          // berhenti diam-diam di tanggal yang tak bisa diubah lagi.
          expoDb.execSync('UPDATE semesters SET start_date = NULL, end_date = NULL;');
          expoDb.execSync(
            'UPDATE events SET valid_until = NULL WHERE course_id IS NOT NULL AND repeat = \'WEEKLY\';'
          );
        }

        // Database baru sengaja kosong: semester pertama dibuat lewat onboarding.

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
    // Di production, ini berarti SQLite gagal init â€” wajib terlihat di log.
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

