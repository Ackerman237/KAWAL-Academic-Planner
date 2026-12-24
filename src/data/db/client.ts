import * as schema from './schema.ts';
import { SQLITE_PRAGMAS } from './pragmas.ts';
import { CREATE_MEETING_TABLES_SQL, CREATE_TABLES_SQL } from './init.ts';

const DB_NAME = 'app.db';

export type AppDatabase = any;

let dbInstance: AppDatabase | null = null;
let isInitialized = false;

export const SCHEMA_VERSION = 7;

export function getDb(): AppDatabase | null {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    const { openDatabaseSync } = require('expo-sqlite');
    const { drizzle } = require('drizzle-orm/expo-sqlite');

    const expoDb = openDatabaseSync(DB_NAME);

    if (!isInitialized) {
      for (const pragma of SQLITE_PRAGMAS) {
        expoDb.execSync(pragma);
      }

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
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        if (userVersion < 3) {
          try {
            expoDb.execSync('ALTER TABLE events ADD COLUMN category TEXT;');
          } catch (migrateErr) {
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
          expoDb.execSync('UPDATE semesters SET start_date = NULL, end_date = NULL;');
          expoDb.execSync(
            'UPDATE events SET valid_until = NULL WHERE course_id IS NOT NULL AND repeat = \'WEEKLY\';'
          );
        }

        if (userVersion < 6) {
          expoDb.execSync(CREATE_MEETING_TABLES_SQL);
          try {
            expoDb.execSync('ALTER TABLE tasks ADD COLUMN meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL;');
          } catch (migrateErr) {
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        if (userVersion < 7) {
          try {
            expoDb.execSync('ALTER TABLE event_exceptions ADD COLUMN new_link TEXT;');
          } catch (migrateErr) {
            if (!String(migrateErr).includes('duplicate column')) {
              throw migrateErr;
            }
          }
        }

        expoDb.execSync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
        expoDb.execSync('COMMIT;');
      } catch (txErr) {
        try {
          expoDb.execSync('ROLLBACK;');
        } catch {
        }
        throw txErr;
      }

      isInitialized = true;
    }

    dbInstance = drizzle(expoDb, { schema });
    return dbInstance;
  } catch (err) {
    console.error('Failed to initialize SQLite (falling back to mock mode):', err);
    return null;
  }
}

let txDepth = 0;

export function runInTransaction<T>(fn: () => T): T {
  if (!getDb()) return fn();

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
    }
    throw err;
  } finally {
    txDepth = 0;
  }
}

