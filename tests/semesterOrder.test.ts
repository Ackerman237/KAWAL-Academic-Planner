import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSemesterNumber,
  sortSemestersByDisplayOrder,
} from '../src/domain/semesterOrder.ts';
import type { Semester } from '../src/domain/types.ts';

function sem(name: string, extra: Partial<Semester> = {}): Semester {
  return {
    id: name,
    name,
    isActive: false,
    createdAt: 0,
    updatedAt: 0,
    ...extra,
  };
}

function names(semesters: Semester[]): string[] {
  return semesters.map((s) => s.name);
}

test('semesterOrder: nomor terbesar tampil paling atas', () => {
  const result = sortSemestersByDisplayOrder([
    sem('Semester 5'),
    sem('Semester 4'),
    sem('Semester 6'),
  ]);

  assert.deepEqual(names(result), ['Semester 6', 'Semester 5', 'Semester 4']);
});

test('semesterOrder: angka dibandingkan numerik, bukan teks', () => {
  const result = sortSemestersByDisplayOrder([
    sem('Semester 9'),
    sem('Semester 10'),
    sem('Semester 2'),
  ]);

  assert.deepEqual(names(result), ['Semester 10', 'Semester 9', 'Semester 2']);
});

test('semesterOrder: sufiks tahun/periode tidak mengganggu nomor', () => {
  assert.equal(parseSemesterNumber('Semester 6 (Genap 2026/2027)'), 6);
  assert.equal(parseSemesterNumber('semester 12'), 12);

  const result = sortSemestersByDisplayOrder([
    sem('Semester 5 (Ganjil 2025/2026)'),
    sem('Semester 6 (Genap 2026/2027)'),
  ]);
  assert.deepEqual(names(result), [
    'Semester 6 (Genap 2026/2027)',
    'Semester 5 (Ganjil 2025/2026)',
  ]);
});

test('semesterOrder: semester tanpa nomor ditaruh di bawah dan tidak menangkap tahun', () => {
  assert.equal(parseSemesterNumber('Semester Antara 2025/2026'), null);
  assert.equal(parseSemesterNumber('Ganjil 2026/2027'), null);

  const result = sortSemestersByDisplayOrder([
    sem('Semester Antara 2025/2026', { startDate: '2025-07-01' }),
    sem('Semester 4'),
    sem('Ganjil 2026/2027', { startDate: '2026-09-01' }),
    sem('Semester 6'),
  ]);

  assert.deepEqual(names(result), [
    'Semester 6',
    'Semester 4',
    'Ganjil 2026/2027',
    'Semester Antara 2025/2026',
  ]);
});

test('semesterOrder: nomor sama memakai periode terbaru lalu created_at terbaru', () => {
  const byStartDate = sortSemestersByDisplayOrder([
    sem('Semester 5', { id: 'lama', startDate: '2025-02-01' }),
    sem('Semester 5', { id: 'baru', startDate: '2026-02-01' }),
  ]);
  assert.deepEqual(
    byStartDate.map((s) => s.id),
    ['baru', 'lama']
  );

  const byCreatedAt = sortSemestersByDisplayOrder([
    sem('Semester 5', { id: 'dibuat-awal', createdAt: 1 }),
    sem('Semester 5', { id: 'dibuat-akhir', createdAt: 2 }),
  ]);
  assert.deepEqual(
    byCreatedAt.map((s) => s.id),
    ['dibuat-akhir', 'dibuat-awal']
  );
});

test('semesterOrder: tidak mengubah array masukan dan aman untuk 0/1 item', () => {
  const input = [sem('Semester 4'), sem('Semester 6')];
  const snapshot = names(input);

  sortSemestersByDisplayOrder(input);
  assert.deepEqual(names(input), snapshot);

  assert.deepEqual(sortSemestersByDisplayOrder([]), []);
  assert.deepEqual(names(sortSemestersByDisplayOrder([sem('Semester 3')])), [
    'Semester 3',
  ]);
});
