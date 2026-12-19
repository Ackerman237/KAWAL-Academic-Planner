import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE_COLOR_KEYS, pickNextCourseColor } from '../src/domain/courseColors.ts';

test('courseColors: semester kosong mulai dari warna pertama', () => {
  assert.equal(pickNextCourseColor([]), COURSE_COLOR_KEYS[0]);
});

test('courseColors: mata kuliah berurutan selalu berganti warna', () => {
  const used: string[] = [];
  for (let i = 0; i < 6; i++) used.push(pickNextCourseColor(used));
  assert.deepEqual(used, [...COURSE_COLOR_KEYS]);
  assert.notEqual(pickNextCourseColor(used), used[used.length - 1]);
});

test('courseColors: pilih warna paling jarang dipakai, bukan sama dengan yang terakhir', () => {
  assert.equal(pickNextCourseColor(['periwinkle', 'lilac', 'pink', 'sky', 'peach', 'stone', 'periwinkle']), 'lilac');
  assert.equal(pickNextCourseColor(['periwinkle', 'pink']), 'sky');
  assert.equal(pickNextCourseColor(['tidak-dikenal']), 'periwinkle');
});
