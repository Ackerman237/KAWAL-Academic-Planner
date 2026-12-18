import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AlarmDraft } from '../src/domain/types.ts';
import {
  alarmIdentifier,
  planOsSync,
  snoozeIdentifier,
  routeForDeepLink,
} from '../src/domain/alarmOsSync.ts';
import { buildEventBody } from '../src/domain/alarmPlan.ts';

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

test('planOsSync: alarm tunda tidak dibatalkan rekonsiliasi', () => {
  const plan = planOsSync([], [snoozeIdentifier('r1', 123)], NOW);
  assert.deepEqual(plan.toCancel, []);
});

test('routeForDeepLink: memetakan host ke rute tab', () => {
  assert.equal(routeForDeepLink('academicplanner://event/e1'), '/(tabs)/calendar');
  assert.equal(routeForDeepLink('academicplanner://task/t1'), '/(tabs)/tasks');
  assert.equal(routeForDeepLink('academicplanner://settings'), '/settings');
  assert.equal(routeForDeepLink('academicplanner://x'), null);
  assert.equal(routeForDeepLink(undefined), null);
});

test('buildEventBody: format sesuai desain notifikasi', () => {
  assert.equal(buildEventBody(15, 480, 'R.302'), 'Mulai dalam 15 menit (08:00) • Ruang R.302');
  assert.equal(buildEventBody(0, 480), 'Mulai sekarang (08:00)');
});

test('planOsSync: alarm uji tidak pernah dibatalkan', () => {
  const plan = planOsSync([], ['rem-test-1|test'], NOW);
  assert.deepEqual(plan.toCancel, []);
});
