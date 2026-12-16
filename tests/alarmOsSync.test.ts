import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AlarmDraft } from '../src/domain/types.ts';
import { alarmIdentifier, planOsSync } from '../src/domain/alarmOsSync.ts';

const NOW = 1_000_000;

function draft(reminderId: string, occurrenceKey: string, fireAt: number): AlarmDraft {
  return { reminderId, occurrenceKey, fireAt, channel: 'ALARM', title: 't' };
}

test('planOsSync: jadwalkan hanya alarm masa depan', () => {
  const plan = planOsSync([draft('a', '1', NOW + 10), draft('b', '1', NOW - 10)], [], NOW);
  assert.deepEqual(plan.toSchedule.map(alarmIdentifier), ['a|1']);
  assert.deepEqual(plan.toCancel, []);
});

test('planOsSync: batalkan alarm usang, pertahankan yang masih dibutuhkan', () => {
  const plan = planOsSync([draft('a', '1', NOW + 10)], ['a|1', 'old|9'], NOW);
  assert.deepEqual(plan.toCancel, ['old|9']);
});

test('planOsSync: alarm uji tidak pernah dibatalkan', () => {
  const plan = planOsSync([], ['rem-test-1|test'], NOW);
  assert.deepEqual(plan.toCancel, []);
});
