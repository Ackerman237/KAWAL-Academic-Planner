import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEarlyOpen, visibleHours } from '../src/domain/calendarTimeline.ts';

test('dini hari terlipat kalau tidak ada isinya', () => {
  assert.equal(isEarlyOpen([new Map([[2, []], [9, ['kuliah']]])], null), false);
  assert.equal(visibleHours(false)[0], 7);
});

test('dini hari terbuka otomatis kalau ada jadwal atau tugas', () => {
  assert.equal(isEarlyOpen([new Map(), new Map([[0, ['tugas']]])], null), true);
  assert.equal(visibleHours(true)[0], 0);
  assert.equal(visibleHours(true).length, 24);
});

test('pilihan pengguna mengalahkan otomatis', () => {
  assert.equal(isEarlyOpen([new Map([[1, ['belajar']]])], false), false);
  assert.equal(isEarlyOpen([new Map()], true), true);
});
