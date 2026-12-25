import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TASK_FILTERS,
  filterAndSortTasks,
  isTaskFilterActive,
  nearestTaskOfType,
  type FilterableTask,
} from '../src/domain/taskFilter.ts';

const NOW = new Date(2026, 10, 14, 12, 0).getTime();
const DAY = 86_400_000;

const make = (patch: Partial<FilterableTask>): FilterableTask => ({
  effectivePriority: 1,
  dueAt: NOW + DAY,
  createdAt: 0,
  ...patch,
});

test('filter bawaan tidak aktif dan tidak menyaring apa pun', () => {
  assert.equal(isTaskFilterActive(DEFAULT_TASK_FILTERS), false);
  assert.equal(filterAndSortTasks([make({}), make({})], DEFAULT_TASK_FILTERS, NOW).length, 2);
});

test('rentang 7 hari membuang yang terlambat dan yang lebih jauh', () => {
  const items = [make({ dueAt: NOW - DAY }), make({ dueAt: NOW + DAY }), make({ dueAt: NOW + 8 * DAY })];
  const result = filterAndSortTasks(items, { ...DEFAULT_TASK_FILTERS, dueWindow: 'WEEK' }, NOW);
  assert.deepEqual(result.map((item) => item.dueAt), [NOW + DAY]);
});

test('jenis terdekat mendahulukan tenggat yang belum lewat', () => {
  const items = [
    make({ type: 'QUIZ', dueAt: NOW - DAY }),
    make({ type: 'QUIZ', dueAt: NOW + 3 * DAY }),
    make({ type: 'REPORT', dueAt: NOW + DAY }),
  ];
  assert.equal(nearestTaskOfType(items, 'QUIZ', NOW)?.dueAt, NOW + 3 * DAY);
});
