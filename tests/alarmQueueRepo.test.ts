import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Reminder } from '../src/domain/types.ts';
import {
  getRemindersFromDb,
  insertReminderToDb,
  deleteReminderFromDb,
} from '../src/data/repositories/remindersRepo.ts';
import {
  reconcileAlarmQueue,
  getActiveAlarmQueue,
  createTestAlarm,
} from '../src/data/repositories/alarmQueueRepo.ts';

test('remindersRepo: can read fallback reminders safely and insert new reminder', () => {
  const initial = getRemindersFromDb();
  assert.ok(Array.isArray(initial));

  const testRem: Reminder = {
    id: 'rem-unit-test-1',
    targetType: 'TASK',
    taskId: 'task-test-1',
    title: 'Reminder Unit Test',
    channel: 'NOTIFICATION',
    offsetMin: 30,
    isEnabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  assert.doesNotThrow(() => {
    insertReminderToDb(testRem);
    deleteReminderFromDb(testRem.id);
  });
});

test('alarmQueueRepo: reconcileAlarmQueue calculates and returns valid alarm drafts', () => {
  const now = 1794960000000; // Epoch uji
  const drafts = reconcileAlarmQueue(now);

  assert.ok(Array.isArray(drafts));
  // Tiap draft harus memiliki reminderId, fireAt, dan title
  for (const draft of drafts) {
    assert.ok(draft.reminderId);
    assert.ok(draft.fireAt > now);
    assert.ok(draft.title.length > 0);
  }
});

test('alarmQueueRepo: createTestAlarm produces test draft with accurate fireAt offset', () => {
  const before = Date.now();
  const testDraft = createTestAlarm(60_000, 'ALARM');
  const after = Date.now();

  assert.ok(testDraft.fireAt >= before + 60_000);
  assert.ok(testDraft.fireAt <= after + 60_000);
  assert.equal(testDraft.channel, 'ALARM');
  assert.ok(testDraft.title.includes('Tes'));
});

test('alarmQueueRepo: getActiveAlarmQueue returns an array without crashing', () => {
  const queue = getActiveAlarmQueue(10);
  assert.ok(Array.isArray(queue));
});
