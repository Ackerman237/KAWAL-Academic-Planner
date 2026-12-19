import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthGridMatrix, isoWeekday } from '../src/domain/time.ts';

test('buildMonthGridMatrix: generates full 42-cell matrix for November 2026 with leading/trailing days', () => {
  const matrix = buildMonthGridMatrix('2026-11-19');

  // November 2026: tgl 1 adalah Minggu, tgl 30 adalah Senin -> 6 leading + 30 bulan ini + 6 trailing = 42 sel
  assert.equal(matrix.length, 42);

  // 6 hari pertama adalah Oktober 2026 (26-31 Okt)
  assert.equal(matrix[0]?.date, '2026-10-26');
  assert.equal(matrix[0]?.dayNumber, 26);
  assert.equal(matrix[0]?.isCurrentMonth, false);
  assert.equal(matrix[0]?.isSunday, false);

  assert.equal(matrix[5]?.date, '2026-10-31');
  assert.equal(matrix[5]?.dayNumber, 31);
  assert.equal(matrix[5]?.isCurrentMonth, false);

  // Hari ke-7 adalah 1 November 2026 (Minggu)
  assert.equal(matrix[6]?.date, '2026-11-01');
  assert.equal(matrix[6]?.dayNumber, 1);
  assert.equal(matrix[6]?.isCurrentMonth, true);
  assert.equal(matrix[6]?.isSunday, true);

  // Hari ke-36 adalah 30 November 2026 (Senin)
  assert.equal(matrix[35]?.date, '2026-11-30');
  assert.equal(matrix[35]?.dayNumber, 30);
  assert.equal(matrix[35]?.isCurrentMonth, true);
  assert.equal(matrix[35]?.isSunday, false);

  // 6 hari terakhir adalah Desember 2026 (1-6 Des)
  assert.equal(matrix[36]?.date, '2026-12-01');
  assert.equal(matrix[36]?.dayNumber, 1);
  assert.equal(matrix[36]?.isCurrentMonth, false);

  assert.equal(matrix[41]?.date, '2026-12-06');
  assert.equal(matrix[41]?.dayNumber, 6);
  assert.equal(matrix[41]?.isCurrentMonth, false);
  assert.equal(matrix[41]?.isSunday, true);
});

test('buildMonthGridMatrix: handles month starting on Monday without leading padding', () => {
  // Februari 2021 dimulai pada hari Senin (2021-02-01) dan berakhir pada hari Minggu (2021-02-28)
  const matrix = buildMonthGridMatrix('2021-02-15');

  // Persis 28 hari (4 baris x 7 kolom)
  assert.equal(matrix.length, 28);
  assert.equal(matrix[0]?.date, '2021-02-01');
  assert.equal(matrix[0]?.dayNumber, 1);
  assert.equal(matrix[0]?.isCurrentMonth, true);
  assert.equal(matrix[matrix.length - 1]?.date, '2021-02-28');
  assert.equal(matrix[matrix.length - 1]?.dayNumber, 28);
  assert.equal(matrix[matrix.length - 1]?.isCurrentMonth, true);
  assert.equal(matrix[matrix.length - 1]?.isSunday, true);
});

import { getLocalTimezoneLabel } from '../src/domain/time.ts';

test('getLocalTimezoneLabel: maps Indonesian timezones dynamically', () => {
  assert.equal(getLocalTimezoneLabel('Asia/Jakarta'), 'WIB');
  assert.equal(getLocalTimezoneLabel('Asia/Pontianak'), 'WIB');
  assert.equal(getLocalTimezoneLabel('Asia/Makassar'), 'WITA');
  assert.equal(getLocalTimezoneLabel('Asia/Jayapura'), 'WIT');
});
