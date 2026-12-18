import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { CREATE_TABLES_SQL } from '../src/data/db/init.ts';
import {
  applySemesterCreate,
  SEMESTER_UPSERT_SQL,
  type SqlParam,
} from '../src/data/repositories/semestersRepo.ts';
import {
  validateSemesterName,
  SEMESTER_NAME_MAX_LENGTH,
} from '../src/domain/validation.ts';
import type { Semester } from '../src/domain/types.ts';

/**
 * Regresi bug: membuat semester baru dengan "Jadikan semester aktif saat ini"
 * pernah gagal dengan "FOREIGN KEY constraint failed".
 *
 * Penyebabnya `INSERT OR REPLACE` + partial unique index `ux_semesters_one_active`:
 * REPLACE menghapus baris aktif lama lebih dulu, lalu ditolak FK RESTRICT dari
 * courses/events/tasks. Test ini menjalankan DDL & SQL yang sama dengan
 * produksi memakai SQLite murni (node:sqlite).
 */

function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(CREATE_TABLES_SQL);
  return db;
}

function runner(db: DatabaseSync) {
  return (sql: string, params: SqlParam[]) => {
    db.prepare(sql).run(...params);
  };
}

function sampleSemester(overrides: Partial<Semester> = {}): Semester {
  return {
    id: 'sem-new',
    name: 'Semester 6',
    isActive: true,
    createdAt: 2000,
    updatedAt: 2000,
    ...overrides,
  };
}

/** Meniru kondisi perangkat: semester aktif hasil seed sudah punya mata kuliah. */
function seedActiveSemesterWithCourse(db: DatabaseSync) {
  db.prepare(SEMESTER_UPSERT_SQL).run('sem-5', 'Semester 5', null, null, 1, null, 1000, 1000);
  db.prepare(
    `INSERT INTO courses (id, semester_id, name, credits, color_key, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?);`
  ).run('c-1', 'sem-5', 'Struktur Data', 3, 'periwinkle', 0, 1000, 1000);
  db.prepare(
    `INSERT INTO tasks (id, semester_id, title, due_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?);`
  ).run('t-1', 'sem-5', 'Laporan Praktikum', 1_800_000_000_000, 1000, 1000);
}

test('semester: membuat semester aktif baru tidak menghapus semester lama & turunannya', () => {
  const db = createDb();
  seedActiveSemesterWithCourse(db);

  applySemesterCreate(runner(db), sampleSemester(), true);

  const semesters = db
    .prepare('SELECT id, name, is_active FROM semesters ORDER BY created_at ASC;')
    .all() as Array<{ id: string; name: string; is_active: number }>;

  assert.equal(semesters.length, 2, 'semester lama harus tetap ada');
  assert.equal(semesters.find((s) => s.id === 'sem-5')?.is_active, 0);
  assert.equal(semesters.find((s) => s.id === 'sem-new')?.is_active, 1);
  assert.equal(
    semesters.filter((s) => s.is_active === 1).length,
    1,
    'hanya boleh ada satu semester aktif'
  );

  const courseCount = db
    .prepare('SELECT COUNT(*) AS count FROM courses WHERE semester_id = ?;')
    .get('sem-5') as { count: number };
  const taskCount = db
    .prepare('SELECT COUNT(*) AS count FROM tasks WHERE semester_id = ?;')
    .get('sem-5') as { count: number };

  assert.equal(courseCount.count, 1, 'mata kuliah semester lama tidak boleh hilang');
  assert.equal(taskCount.count, 1, 'tugas semester lama tidak boleh hilang');
});

test('semester: upsert id yang sama memperbarui baris tanpa menggandakan data', () => {
  const db = createDb();
  seedActiveSemesterWithCourse(db);

  applySemesterCreate(
    runner(db),
    sampleSemester({ id: 'sem-5', name: 'Semester 5 Revisi', isActive: true }),
    true
  );

  const semesters = db.prepare('SELECT id, name, is_active FROM semesters;').all() as Array<{
    id: string;
    name: string;
    is_active: number;
  }>;

  assert.equal(semesters.length, 1);
  assert.equal(semesters[0]?.name, 'Semester 5 Revisi');
  assert.equal(semesters[0]?.is_active, 1);
  assert.equal(
    (db.prepare('SELECT COUNT(*) AS count FROM courses;').get() as { count: number }).count,
    1
  );
});

test('semester: upsert yang menabrak aturan satu-aktif gagal bersih tanpa menghapus data', () => {
  const db = createDb();
  seedActiveSemesterWithCourse(db);

  assert.throws(
    () =>
      // Menulis is_active = 1 untuk id baru: menabrak unique index parsial.
      db.prepare(SEMESTER_UPSERT_SQL).run('sem-lain', 'Semester Lain', null, null, 1, null, 3000, 3000),
    /UNIQUE constraint failed/
  );

  const semesters = db.prepare('SELECT id FROM semesters;').all() as Array<{ id: string }>;
  assert.deepEqual(
    semesters.map((s) => s.id),
    ['sem-5'],
    'baris lama harus utuh setelah upsert gagal'
  );
  assert.equal(
    (db.prepare('SELECT COUNT(*) AS count FROM courses;').get() as { count: number }).count,
    1
  );
});

test('semester: aktivasi memindahkan status aktif secara tunggal', () => {
  const db = createDb();
  seedActiveSemesterWithCourse(db);
  applySemesterCreate(runner(db), sampleSemester({ isActive: false }), false);

  applySemesterCreate(runner(db), sampleSemester({ id: 'sem-7', name: 'Semester 7' }), true);

  const active = db
    .prepare('SELECT id FROM semesters WHERE is_active = 1;')
    .all() as Array<{ id: string }>;
  assert.equal(active.length, 1);
  assert.equal(active[0]?.id, 'sem-7');
});

test('validasi nama semester: menolak duplikat meski spasi & kapitalisasi berbeda', () => {
  const result = validateSemesterName('semester        5', ['Semester 5']);
  assert.equal(result.isValid, false);
  assert.match(result.error ?? '', /sudah ada/);
  assert.equal(result.name, undefined);
});

test('validasi nama semester: menerima nama semester antara dan ganjil/genap', () => {
  const antara = validateSemesterName('semester antara 2025/2026', ['Semester 5']);
  assert.equal(antara.isValid, true);
  assert.equal(antara.name, 'Semester Antara 2025/2026');

  const genap = validateSemesterName('Semester Genap 2026/2027', ['Semester 5']);
  assert.equal(genap.isValid, true);
  assert.equal(genap.name, 'Semester Genap 2026/2027');
});

test('validasi nama semester: menolak kosong, "Semester" telanjang, dan nama kepanjangan', () => {
  assert.equal(validateSemesterName('   ', []).isValid, false);
  assert.equal(validateSemesterName('semester', []).isValid, false);

  const tooLong = 'a'.repeat(SEMESTER_NAME_MAX_LENGTH + 1);
  const result = validateSemesterName(tooLong, []);
  assert.equal(result.isValid, false);
  assert.match(result.error ?? '', /maksimal/);
});

test('validasi nama semester: angka saja dinormalisasi menjadi "Semester <n>"', () => {
  const result = validateSemesterName('5', []);
  assert.equal(result.isValid, true);
  assert.equal(result.name, 'Semester 5');
});
