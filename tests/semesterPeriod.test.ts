import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { CREATE_TABLES_SQL } from '../src/data/db/init.ts';
import {
  SEMESTER_EVENT_PERIOD_SYNC_SQL,
  SEMESTER_PERIOD_UPDATE_SQL,
} from '../src/data/repositories/semestersRepo.ts';
import { validateSemesterPeriod } from '../src/domain/validation.ts';
import { formatDateIndoMedium } from '../src/domain/time.ts';
import { alignValidFrom } from '../src/domain/semesterPeriod.ts';

test('periode semester: tanggal opsional, tapi sama atau terbalik ditolak', () => {
  assert.equal(validateSemesterPeriod(undefined, '2027-01-31').isValid, true);
  assert.equal(validateSemesterPeriod('2026-09-01', undefined).isValid, true);
  assert.equal(validateSemesterPeriod(undefined, undefined).isValid, true);

  const reversed = validateSemesterPeriod('2027-01-31', '2026-09-01');
  assert.equal(reversed.isValid, false);
  assert.match(reversed.error ?? '', /setelah/);

  assert.equal(validateSemesterPeriod('2026-09-01', '2026-09-01').isValid, false);
  assert.equal(validateSemesterPeriod('2026-09-01', '2027-01-31').isValid, true);
});

test('periode semester: label tampil memakai format Indonesia', () => {
  assert.equal(formatDateIndoMedium('2026-09-01'), '1 Sep 2026');
  assert.equal(formatDateIndoMedium('2027-01-31'), '31 Jan 2027');
});

function seedSemesterWithEvents(db: DatabaseSync) {
  db.prepare(
    `INSERT INTO semesters (id, name, start_date, end_date, is_active, created_at, updated_at)
     VALUES ('sem-5', 'Semester 5', '2026-09-01', '2027-01-31', 1, 1000, 1000);`
  ).run();
  db.prepare(
    `INSERT INTO courses (id, semester_id, name, credits, color_key, sort_order, created_at, updated_at)
     VALUES ('c-1', 'sem-5', 'Struktur Data', 3, 'periwinkle', 0, 1000, 1000);`
  ).run();
  db.prepare(
    `INSERT INTO events (id, semester_id, course_id, kind, title, repeat, weekday, interval_weeks,
                         valid_from, valid_until, start_min, end_min, created_at, updated_at)
     VALUES ('ev-kuliah', 'sem-5', 'c-1', 'LECTURE', 'Struktur Data', 'WEEKLY', 1, 1,
             '2026-09-01', '2027-01-31', 480, 630, 1000, 1000);`
  ).run();
  db.prepare(
    `INSERT INTO events (id, semester_id, course_id, kind, category, title, repeat, date,
                         start_min, end_min, created_at, updated_at)
     VALUES ('ev-pribadi', 'sem-5', NULL, 'PERSONAL', 'lainnya', 'Rapat Hima', 'NONE', '2026-10-10',
             960, 1020, 1000, 1000);`
  ).run();
}

test('periode semester: ubah periode menggeser valid_until event kuliah saja', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(CREATE_TABLES_SQL);
  seedSemesterWithEvents(db);

  db.prepare(SEMESTER_PERIOD_UPDATE_SQL).run('2026-09-01', '2027-06-30', 2000, 'sem-5');
  db.prepare(SEMESTER_EVENT_PERIOD_SYNC_SQL).run('2027-06-30', 2000, 'sem-5');

  const semester = db
    .prepare('SELECT start_date, end_date, updated_at FROM semesters WHERE id = ?;')
    .get('sem-5') as { start_date: string; end_date: string; updated_at: number };
  assert.equal(semester.start_date, '2026-09-01');
  assert.equal(semester.end_date, '2027-06-30');
  assert.equal(semester.updated_at, 2000);

  const events = db
    .prepare('SELECT id, valid_until, updated_at FROM events ORDER BY id;')
    .all() as Array<{ id: string; valid_until: string | null; updated_at: number }>;

  assert.equal(events.find((e) => e.id === 'ev-kuliah')?.valid_until, '2027-06-30');
  assert.equal(events.find((e) => e.id === 'ev-kuliah')?.updated_at, 2000);
  assert.equal(
    events.find((e) => e.id === 'ev-pribadi')?.valid_until,
    null,
    'aktivitas pribadi tidak boleh ikut diubah'
  );
});

test('periode semester: tanggal mulai menggeser jadwal mingguan', () => {
  assert.equal(alignValidFrom('2026-12-23', '2026-09-01', 1, '2026-12-23'), '2026-09-01');
  assert.equal(alignValidFrom('2026-12-23', '2027-02-01', 1, '2026-12-23'), '2027-02-01');
});

test('periode semester: tanggal mulai dikosongkan tidak menahan jadwal di masa depan', () => {
  assert.equal(alignValidFrom('2027-02-01', undefined, 1, '2026-12-23'), '2026-12-23');
  assert.equal(alignValidFrom('2026-09-01', undefined, 1, '2026-12-23'), '2026-09-01');
});

test('periode semester: jadwal dua mingguan tetap di minggu yang sama', () => {
  assert.equal(alignValidFrom('2026-12-21', '2027-01-04', 2, '2026-12-23'), '2027-01-04');
  assert.equal(alignValidFrom('2026-12-21', '2026-12-30', 2, '2026-12-23'), '2027-01-04');
});
