import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leadParts, snoozeMinutesFor } from '../../src/domain/alarmOsSync.ts';

test('jarak pengingat memakai satuan terbesar yang pas', () => {
  assert.deepEqual(leadParts(0), { unit: 'now', count: 0 });
  assert.deepEqual(leadParts(30), { unit: 'minutes', count: 30 });
  assert.deepEqual(leadParts(60), { unit: 'hours', count: 1 });
  assert.deepEqual(leadParts(90), { unit: 'minutes', count: 90 });
  assert.deepEqual(leadParts(1_440), { unit: 'days', count: 1 });
  assert.deepEqual(leadParts(10_080), { unit: 'weeks', count: 1 });
});

test('lama tunda: 5 menit untuk jadwal, 10 menit untuk tugas', () => {
  assert.equal(snoozeMinutesFor('EVENT'), 5);
  assert.equal(snoozeMinutesFor('TASK'), 10);
});
