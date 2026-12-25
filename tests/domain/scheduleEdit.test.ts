import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentEvents, findWeeklyConflict, planScheduleEdit } from '../../src/domain/scheduleEdit.ts';
import { expandOccurrences } from '../../src/domain/occurrences.ts';
import type { Event, EventException } from '../../src/domain/types.ts';

// 2026-12-24 adalah hari Kamis.
const TODAY = '2026-12-24';

const weekly: Event = {
  id: 'ev-1',
  semesterId: 's',
  kind: 'LECTURE',
  title: 'Basis Data',
  repeat: 'WEEKLY',
  weekday: 4,
  intervalWeeks: 1,
  validFrom: '2026-12-03',
  validUntil: '2027-01-28',
  startMin: 480,
  endMin: 580,
  createdAt: 1,
  updatedAt: 1,
};

const cancelled = (date: string): EventException => ({
  id: `exc-ev-1-${date}`,
  eventId: 'ev-1',
  date,
  type: 'CANCELLED',
  createdAt: 1,
});

test('ubah mulai hari ini: riwayat tetap, pertemuan berikutnya berubah', () => {
  const plan = planScheduleEdit(weekly, { ...weekly, startMin: 600, endMin: 700 }, [], TODAY);
  assert.equal(plan.end?.validUntil, '2026-12-23');
  assert.equal(plan.insert?.id, 'ev-1@2026-12-24');

  const times = expandOccurrences([plan.end!, plan.insert!], [], '2026-12-17', '2026-12-31').map(
    (o) => `${o.date} ${o.startMin}`
  );
  assert.deepEqual(times, ['2026-12-17 480', '2026-12-24 600', '2026-12-31 600']);
});

test('pembatalan yang akan datang ikut pindah selama polanya sama', () => {
  const exceptions = [cancelled('2026-12-17'), cancelled('2026-12-31')];
  const same = planScheduleEdit(weekly, { ...weekly, room: 'B' }, exceptions, TODAY);
  assert.deepEqual(same.removeExceptions.map((x) => x.date), ['2026-12-31']);
  assert.deepEqual(same.addExceptions.map((x) => x.eventId), ['ev-1@2026-12-24']);

  const moved = planScheduleEdit(weekly, { ...weekly, weekday: 5 }, exceptions, TODAY);
  assert.equal(moved.addExceptions.length, 0);
});

test('giliran tiap 2 minggu tidak bergeser', () => {
  const biweekly = { ...weekly, intervalWeeks: 2 };
  const plan = planScheduleEdit(biweekly, { ...biweekly, room: 'B' }, [], TODAY);
  const dates = (events: Event[]) =>
    expandOccurrences(events, [], '2026-12-03', '2027-01-14').map((o) => o.date);
  assert.deepEqual(dates([plan.end!, plan.insert!]), dates([biweekly]));
});

test('jadwal yang belum mulai ditimpa langsung', () => {
  const future = { ...weekly, validFrom: '2027-01-07' };
  const plan = planScheduleEdit(future, { ...future, startMin: 600 }, [], TODAY);
  assert.equal(plan.update?.startMin, 600);
  assert.equal(plan.insert, undefined);
});

test('versi lama tidak muncul di daftar dan tidak dianggap bentrok', () => {
  const plan = planScheduleEdit(weekly, { ...weekly, weekday: 5 }, [], TODAY);
  const events = [plan.end!, plan.insert!];
  assert.deepEqual(currentEvents(events).map((e) => e.id), ['ev-1@2026-12-24']);
  assert.equal(findWeeklyConflict(events, { weekday: 4, startMin: 480, endMin: 580 }, TODAY), null);
  assert.equal(findWeeklyConflict(events, { weekday: 5, startMin: 480, endMin: 580 }, TODAY)?.id, plan.insert!.id);
  assert.equal(
    findWeeklyConflict(events, { weekday: 5, startMin: 480, endMin: 580 }, TODAY, plan.insert!.id),
    null
  );
});
