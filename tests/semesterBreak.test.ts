import { test } from 'node:test';
import assert from 'node:assert/strict';
import { academicTerm } from '../src/domain/semesterPeriod.ts';
import { breakTimeError } from '../src/domain/breakTimes.ts';
import { formatDateRangeMedium } from '../src/domain/time.ts';

test('tahun ajaran dihitung dari tanggal mulai semester', () => {
  assert.deepEqual(academicTerm('2026-07-01'), { term: 'odd', from: 2026, to: 2027 });
  assert.deepEqual(academicTerm('2026-12-31'), { term: 'odd', from: 2026, to: 2027 });
  assert.deepEqual(academicTerm('2026-01-01'), { term: 'even', from: 2025, to: 2026 });
  assert.deepEqual(academicTerm('2026-06-30'), { term: 'even', from: 2025, to: 2026 });
});

test('rentang tanggal menulis tahun awal hanya bila berbeda', () => {
  assert.match(formatDateRangeMedium('2026-02-02', '2026-06-20'), /^2 \S{3} – 20 \S{3} 2026$/);
  assert.match(formatDateRangeMedium('2026-09-07', '2027-01-15'), /^7 \S{3} 2026 – 15 \S{3} 2027$/);
});

test('jam istirahat: selesai harus lebih lambat dari mulai', () => {
  const ok = { enabled: true, startMin: 720, endMin: 780, fridaySpecialEnabled: true, fridayStartMin: 690, fridayEndMin: 780 };
  assert.equal(breakTimeError(ok), null);
  assert.equal(breakTimeError({ ...ok, endMin: 660 }), 'regular');
  assert.equal(breakTimeError({ ...ok, fridayEndMin: 690 }), 'friday');
  assert.equal(breakTimeError({ ...ok, fridaySpecialEnabled: false, fridayEndMin: 0 }), null);
  assert.equal(breakTimeError({ ...ok, enabled: false, endMin: 0 }), null);
});
