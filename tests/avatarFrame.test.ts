import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_IDS, countFinishedSemesters, countOnTime, earnedFrames, nextStreak } from '../src/domain/avatarFrame.ts';
import { resources } from '../src/i18n/index.ts';

test('hitungan harian: sama hari tetap, besoknya naik, terlewat mulai lagi', () => {
  const first = nextStreak(undefined, '2026-12-31');
  assert.equal(first.count, 1);
  assert.equal(nextStreak(first, '2026-12-31'), first);
  assert.equal(nextStreak(first, '2027-01-01').count, 2);
  assert.equal(nextStreak(first, '2027-01-02').count, 1);
});

test('tugas tepat waktu dan semester selesai', () => {
  const task = { status: 'DONE', dueAt: 100, completedAt: 100 } as any;
  assert.equal(countOnTime([task, { ...task, completedAt: 101 }, { ...task, deletedAt: 1 }, { ...task, status: 'TODO' }]), 1);
  const semesters = [{ id: 'a', endDate: '2026-06-30' }, { id: 'b', endDate: '2026-06-30' }, { id: 'c', endDate: '2027-06-30' }] as any;
  assert.equal(countFinishedSemesters(semesters, [{ semesterId: 'a' }, { semesterId: 'c' }] as any, '2026-12-25'), 1);
});

test('bingkai terbuka sesuai syarat', () => {
  assert.deepEqual(earnedFrames({ streak: 0, semesters: 0, onTime: 0 }), ['plain']);
  assert.deepEqual(earnedFrames({ streak: 7, semesters: 1, onTime: 19 }), ['plain', 'sprout', 'cat', 'toga']);
});

test('tiap bingkai punya nama di dua bahasa', () => {
  for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
    for (const id of FRAME_IDS) assert.ok(dict.frames.name[id], id);
  }
});
