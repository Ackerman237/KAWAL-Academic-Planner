import test from 'node:test';
import assert from 'node:assert/strict';
import { isTaskArchivedByAge, normalizeTaskArchivePolicy } from '../src/domain/taskArchive.ts';
import { buildTasksViewData } from '../src/data/repositories/tasksRepo.ts';
import type { Task } from '../src/domain/types.ts';

const DAY_MS = 86_400_000;
const NOW = 1_800_000_000_000;

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 't-1',
    semesterId: 'sem1',
    title: 'Tugas Uji',
    type: 'ASSIGNMENT',
    dueAt: NOW + DAY_MS,
    dueHasTime: false,
    priority: 1,
    status: 'TODO',
    createdAt: NOW - 10 * DAY_MS,
    updatedAt: NOW - 10 * DAY_MS,
    ...overrides,
  };
}

test('taskArchive: normalizeTaskArchivePolicy falls back to 7D', () => {
  assert.equal(normalizeTaskArchivePolicy(undefined), '7D');
  assert.equal(normalizeTaskArchivePolicy('invalid'), '7D');
  assert.equal(normalizeTaskArchivePolicy('30D'), '30D');
  assert.equal(normalizeTaskArchivePolicy('NEVER'), 'NEVER');
});

test('taskArchive: isTaskArchivedByAge respects 7D, 30D, NEVER, and active tasks', () => {
  const done6d = makeTask({ status: 'DONE', completedAt: NOW - 6 * DAY_MS });
  const done8d = makeTask({ status: 'DONE', completedAt: NOW - 8 * DAY_MS });
  const done31d = makeTask({ status: 'DONE', completedAt: NOW - 31 * DAY_MS });
  const todo = makeTask({ status: 'TODO' });

  assert.equal(isTaskArchivedByAge(done6d, '7D', NOW), false);
  assert.equal(isTaskArchivedByAge(done8d, '7D', NOW), true);
  assert.equal(isTaskArchivedByAge(done8d, '30D', NOW), false);
  assert.equal(isTaskArchivedByAge(done31d, '30D', NOW), true);
  assert.equal(isTaskArchivedByAge(done31d, 'NEVER', NOW), false);
  assert.equal(isTaskArchivedByAge(todo, '7D', NOW), false);
});

test('buildTasksViewData: hides DONE tasks older than archivePolicy from doneTasks', () => {
  const tasks: Task[] = [
    makeTask({ id: 't-todo', status: 'TODO' }),
    makeTask({ id: 't-recent-done', status: 'DONE', completedAt: NOW - 2 * DAY_MS }),
    makeTask({ id: 't-old-done', status: 'DONE', completedAt: NOW - 10 * DAY_MS }),
  ];

  const view7d = buildTasksViewData({
    allTasks: tasks,
    allCourses: [],
    semesterId: 'sem1',
    nowTime: NOW,
    archivePolicy: '7D',
  });
  assert.deepEqual(
    view7d.doneTasks.map((t) => t.id),
    ['t-recent-done']
  );

  const viewNever = buildTasksViewData({
    allTasks: tasks,
    allCourses: [],
    semesterId: 'sem1',
    nowTime: NOW,
    archivePolicy: 'NEVER',
  });
  assert.deepEqual(
    viewNever.doneTasks.map((t) => t.id),
    ['t-recent-done', 't-old-done']
  );

  const viewManual = buildTasksViewData({
    allTasks: tasks,
    allCourses: [],
    semesterId: 'sem1',
    nowTime: NOW,
    archivePolicy: '7D',
    manuallyArchivedIds: ['t-recent-done'],
  });
  assert.equal(viewManual.doneTasks.length, 0);
});
