import test from 'node:test';
import assert from 'node:assert/strict';
import { monthFold, nowLineIndex } from '../src/domain/agenda.ts';

const size = { day: 44, gap: 8, handle: 16 };

test('kalender terbuka setinggi semua minggu dan menyusut ke satu minggu plus pegangan', () => {
  for (const weeks of [4, 5, 6]) {
    const { range, closed } = monthFold(weeks, 0, size);
    assert.equal(closed, 68);
    assert.equal(closed + range, weeks * 44 + (weeks - 1) * 8);
  }
});

test('minggu terpilih naik tepat ke baris pertama', () => {
  assert.equal(monthFold(5, 0, size).lift, 0);
  assert.equal(monthFold(5, 3, size).lift, 156);
  assert.equal(monthFold(5, -1, size).lift, 0);
});

test('garis jam sekarang berada sebelum isi pertama yang belum mulai', () => {
  const items = [{ startMin: 480 }, { startMin: 600 }, { startMin: 780 }];
  assert.equal(nowLineIndex(items, 400), 0);
  assert.equal(nowLineIndex(items, 600), 2);
  assert.equal(nowLineIndex(items, 900), 3);
  assert.equal(nowLineIndex([], 900), 0);
});
