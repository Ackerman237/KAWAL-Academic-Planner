import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addReminderSpec,
  buildReminderId,
  customToOffsetMin,
  decomposeOffset,
  MAX_REMINDERS_PER_TARGET,
  removeReminderSpec,
  setReminderSpecChannel,
  sortReminderSpecs,
  type ReminderSpec,
} from '../src/domain/reminderOffsets.ts';

const n = (offsetMin: number): ReminderSpec => ({ offsetMin, channel: 'NOTIFICATION' });

test('customToOffsetMin: konversi satuan dan penolakan nilai tidak valid', () => {
  assert.equal(customToOffsetMin(2, 'DAY'), 2880);
  assert.equal(customToOffsetMin(90, 'MINUTE'), 90);
  assert.equal(customToOffsetMin(1, 'WEEK'), 10080);
  assert.equal(customToOffsetMin(0, 'HOUR'), null);
  assert.equal(customToOffsetMin(1.5, 'HOUR'), null);
  assert.equal(customToOffsetMin(-3, 'DAY'), null);
  assert.equal(customToOffsetMin(5, 'WEEK'), null, 'lebih dari 4 minggu ditolak');
  assert.equal(customToOffsetMin(4, 'WEEK'), 40320);
});

test('decomposeOffset: memakai satuan terbesar yang membagi habis', () => {
  assert.deepEqual(decomposeOffset(2880), { amount: 2, unit: 'DAY' });
  assert.deepEqual(decomposeOffset(10080), { amount: 1, unit: 'WEEK' });
  assert.deepEqual(decomposeOffset(180), { amount: 3, unit: 'HOUR' });
  assert.deepEqual(decomposeOffset(90), { amount: 90, unit: 'MINUTE' });
  assert.deepEqual(decomposeOffset(30), { amount: 30, unit: 'MINUTE' });
});

test('addReminderSpec: urut terjauh dulu, tanpa offset ganda, ada batas jumlah', () => {
  let list: ReminderSpec[] = [];
  list = addReminderSpec(list, n(60))!;
  list = addReminderSpec(list, n(1440))!;
  list = addReminderSpec(list, n(180))!;
  assert.deepEqual(list.map((s) => s.offsetMin), [1440, 180, 60]);
  assert.equal(addReminderSpec(list, n(180)), null, 'offset sama ditolak');

  let full: ReminderSpec[] = [];
  for (let i = 1; i <= MAX_REMINDERS_PER_TARGET; i++) full = addReminderSpec(full, n(i * 10))!;
  assert.equal(addReminderSpec(full, n(999)), null, 'melebihi batas ditolak');
});

test('removeReminderSpec dan setReminderSpecChannel hanya mengubah offset yang dituju', () => {
  const list = sortReminderSpecs([n(60), n(1440)]);
  assert.deepEqual(removeReminderSpec(list, 60).map((s) => s.offsetMin), [1440]);
  const changed = setReminderSpecChannel(list, 60, 'ALARM');
  assert.equal(changed.find((s) => s.offsetMin === 60)?.channel, 'ALARM');
  assert.equal(changed.find((s) => s.offsetMin === 1440)?.channel, 'NOTIFICATION');
});

test('buildReminderId: unik per offset pada target yang sama', () => {
  assert.notEqual(buildReminderId('task-1', 60), buildReminderId('task-1', 1440));
  assert.equal(buildReminderId('task-1', 60), 'rem-task-1-60');
});
