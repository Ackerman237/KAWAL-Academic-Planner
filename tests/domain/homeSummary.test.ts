import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dayPart, findNextClass, splitSpan } from '../../src/domain/homeSummary.ts';
import type { Event } from '../../src/domain/types.ts';

const TODAY = '2026-11-16';

function once(id: string, date: string, startMin: number, endMin: number): Event {
  return { id, semesterId: 's', kind: 'LECTURE', title: id, repeat: 'NONE', intervalWeeks: 1, date, startMin, endMin, createdAt: 0 };
}

test('findNextClass: kelas yang akan datang dan yang sesudahnya', () => {
  const events = [once('b', TODAY, 600, 700), once('a', TODAY, 480, 580)];
  const next = findNextClass(events, [], TODAY, 400);
  assert.equal(next.state, 'upcoming');
  assert.equal(next.current?.eventId, 'a');
  assert.equal(next.after?.eventId, 'b');
});

test('findNextClass: sedang berlangsung', () => {
  const next = findNextClass([once('a', TODAY, 480, 580)], [], TODAY, 500);
  assert.equal(next.state, 'ongoing');
  assert.equal(next.after, undefined);
});

test('findNextClass: hari ini sudah selesai, tunjukkan besok', () => {
  const events = [once('a', TODAY, 480, 580), once('b', addDays(TODAY, 1), 480, 580)];
  const next = findNextClass(events, [], TODAY, 600);
  assert.equal(next.state, 'done');
  assert.equal(next.current, undefined);
  assert.equal(next.after?.eventId, 'b');
});

test('findNextClass: hari ini kosong, dan kelas dibatalkan tidak dihitung', () => {
  assert.deepEqual(findNextClass([], [], TODAY, 0), { state: 'none', after: undefined });
  const cancelled = findNextClass(
    [once('a', TODAY, 480, 580)],
    [{ eventId: 'a', date: TODAY, type: 'CANCELLED' } as never],
    TODAY,
    0,
  );
  assert.equal(cancelled.state, 'none');
});

test('splitSpan: satuan terbesar', () => {
  assert.deepEqual(splitSpan(80 * 60_000), { unit: 'hours', days: 0, hours: 1, minutes: 20 });
  assert.equal(splitSpan(2 * 86_400_000).unit, 'days');
  assert.equal(splitSpan(-5 * 60_000).minutes, 5);
});

test('dayPart: batas sapaan', () => {
  assert.equal(dayPart(7), 'morning');
  assert.equal(dayPart(11), 'noon');
  assert.equal(dayPart(15), 'afternoon');
  assert.equal(dayPart(18), 'night');
  assert.equal(dayPart(1), 'night');
});
