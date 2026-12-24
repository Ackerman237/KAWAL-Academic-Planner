import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_DRAFT, draftStage, gradesFor, parseDraft, suggestPeriod } from '../../src/domain/onboarding.ts';

test('periode mahasiswa: memakai periode yang belum berakhir', () => {
  assert.deepEqual(suggestPeriod('college', '2026-12-24'), { startDate: '2026-09-07', endDate: '2027-01-15' });
  assert.deepEqual(suggestPeriod('college', '2027-01-16'), { startDate: '2027-02-01', endDate: '2027-06-30' });
});

test('periode pelajar: sesudah 20 Desember pindah ke semester genap', () => {
  assert.deepEqual(suggestPeriod('sma', '2026-10-01'), { startDate: '2026-07-20', endDate: '2026-12-20' });
  assert.deepEqual(suggestPeriod('sma', '2026-12-24'), { startDate: '2027-01-04', endDate: '2027-06-25' });
});

test('pilihan kelas mengikuti jenjang', () => {
  assert.deepEqual(gradesFor('smp'), [7, 8, 9]);
  assert.equal(gradesFor('college').length, 14);
});

test('draf: rusak atau di luar rentang kembali aman', () => {
  assert.deepEqual(parseDraft('{rusak'), EMPTY_DRAFT);
  assert.equal(parseDraft('{"step":99}').step, 8);
  assert.equal(draftStage(parseDraft('{"kind":"school"}')), null);
  assert.equal(draftStage(parseDraft('{"kind":"college"}')), 'college');
});
