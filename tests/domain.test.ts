import test from 'node:test';
import assert from 'node:assert/strict';
import { urgencyScore } from '../src/domain/urgency.ts';
import { overlaps } from '../src/domain/conflicts.ts';
import { formatDateIndoShort, localDateStr } from '../src/domain/time.ts';

test('formatDateIndoShort: formats YYYY-MM-DD as "Jumat, 20 Nov"', () => {
  assert.equal(formatDateIndoShort('2026-11-20'), 'Jumat, 20 Nov');
  assert.equal(formatDateIndoShort('2026-01-01'), 'Kamis, 1 Jan');
});

test('localDateStr: produces YYYY-MM-DD from epoch ms in local time', () => {
  const noonLocal = new Date(2026, 10, 20, 12, 0, 0).getTime();
  assert.equal(localDateStr(noonLocal), '2026-11-20');
});

test('urgencyScore: overdue task has score > 10000 and prioritizes longer overdue', () => {
  const now = 1_700_000_000_000;
  const oneHour = 3_600_000;

  const overdueOneHour = urgencyScore({ dueAt: now - oneHour, priority: 1 }, now);
  const overdueTwoHours = urgencyScore({ dueAt: now - 2 * oneHour, priority: 1 }, now);
  const futureTask = urgencyScore({ dueAt: now + 24 * oneHour, priority: 1 }, now);

  assert.ok(overdueOneHour > 10_000, 'Overdue score must exceed 10000');
  assert.ok(overdueTwoHours > overdueOneHour, 'Longer overdue must score higher');
  assert.ok(overdueOneHour > futureTask, 'Overdue task must score higher than future task');
});

test('urgencyScore: priority weights are applied correctly for future tasks', () => {
  const now = 1_700_000_000_000;
  const due = now + 48 * 3_600_000;

  const lowPriority = urgencyScore({ dueAt: due, priority: 0 }, now);
  const medPriority = urgencyScore({ dueAt: due, priority: 1 }, now);
  const highPriority = urgencyScore({ dueAt: due, priority: 2 }, now);

  assert.equal(Math.round(lowPriority), 270);
  assert.equal(Math.round(medPriority), 310);
  assert.equal(Math.round(highPriority), 370);
});

test('overlaps: accurately detects schedule collisions', () => {
  const classA = { startMin: 450, endMin: 550 };

  const classB = { startMin: 480, endMin: 580 };
  assert.equal(overlaps(classA, classB), true);

  const classC = { startMin: 550, endMin: 650 };
  assert.equal(overlaps(classA, classC), false);

  const classD = { startMin: 600, endMin: 700 };
  assert.equal(overlaps(classA, classD), false);
});
