import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pickHomeCards,
  semesterProgress,
  weekLoad,
  weekTaskProgress,
  type HomeCardFacts,
} from '../src/domain/homeCards.ts';
import type { Task } from '../src/domain/types.ts';

const none: HomeCardFacts = {
  hasClass: false,
  examSoon: false,
  overdue: false,
  showTomorrow: false,
  weekTasks: 0,
  weekItems: 0,
  hasSemester: false,
};

test('kartu Beranda dipilih sesuai urutan, paling banyak tiga', () => {
  const normal = { ...none, hasClass: true, weekTasks: 4, weekItems: 6, hasSemester: true };
  assert.deepEqual(pickHomeCards(normal), ['class', 'progress', 'week']);
  assert.deepEqual(pickHomeCards({ ...normal, examSoon: true }), ['class', 'exam', 'progress']);
  assert.deepEqual(pickHomeCards({ ...normal, showTomorrow: true }), ['class', 'tomorrow', 'progress']);
  assert.deepEqual(pickHomeCards({ ...none, hasClass: true, weekItems: 1, hasSemester: true }), ['class', 'semester']);
  assert.deepEqual(pickHomeCards(none), []);
});

test('progres semester dihitung per minggu', () => {
  assert.deepEqual(semesterProgress('2026-09-07', '2027-01-03', '2026-09-07'), { week: 1, total: 17, ratio: 1 / 17 });
  assert.equal(semesterProgress('2026-09-07', '2027-01-03', '2026-09-14')!.week, 2);
  assert.equal(semesterProgress('2026-09-07', '2027-01-03', '2027-01-04'), null);
  assert.equal(semesterProgress(undefined, '2027-01-03', '2026-09-14'), null);
});

const task = (due: string, status: Task['status']) =>
  ({ dueAt: new Date(`${due}T12:00:00`).getTime(), status }) as Task;

test('kesibukan dan progres hanya menghitung minggu ini', () => {
  const tasks = [task('2026-12-21', 'DONE'), task('2026-12-27', 'TODO'), task('2026-12-28', 'TODO')];
  assert.deepEqual(weekLoad([{ date: '2026-12-21' }, { date: '2026-12-20' }], tasks, '2026-12-21'), [2, 0, 0, 0, 0, 0, 1]);
  const now = new Date('2026-12-24T12:00:00').getTime();
  assert.deepEqual(weekTaskProgress(tasks, '2026-12-21', now), { done: 1, total: 2, overdue: 0 });
});
