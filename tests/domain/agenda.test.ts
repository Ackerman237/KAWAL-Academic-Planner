import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakFor, buildAgenda, groupConflicts, monthWeeks, shiftMonth, splitEarly } from '../../src/domain/agenda.ts';
import { buildMonthGridMatrix } from '../../src/domain/time.ts';
import { expandOccurrences } from '../../src/domain/occurrences.ts';
import type { Event } from '../../src/domain/types.ts';

const occ = (startMin: number, endMin: number, isConflicted = false) => ({
  startMin,
  endMin,
  isConflicted,
  isCancelled: false,
});

test('groupConflicts: jadwal bentrok jadi satu kelompok, yang sendirian tetap baris biasa', () => {
  const items = groupConflicts(buildAgenda([occ(600, 700, true), occ(660, 760, true), occ(900, 960)], [], null));
  assert.deepEqual(items.map((i) => i.type), ['conflict', 'event']);
  assert.ok(items[0]!.type === 'conflict' && items[0]!.endMin === 760 && items[0]!.occurrences.length === 2);
  assert.deepEqual(groupConflicts(buildAgenda([occ(600, 700, true)], [], null)).map((i) => i.type), ['event']);
});

test('splitEarly: sebelum 07:00 dilipat, jeda tidak', () => {
  const slot = { startMin: 0, endMin: 60, label: 'Istirahat' };
  const { early, rest } = splitEarly(buildAgenda([occ(60, 120), occ(420, 480)], [], slot));
  assert.deepEqual(early.map((i) => i.startMin), [60]);
  assert.deepEqual(rest.map((i) => i.type), ['break', 'event']);
});

test('expandOccurrences: pertemuan DELETED hilang walau yang batal diminta', () => {
  const event = {
    id: 'e1', repeat: 'WEEKLY', weekday: 7, validFrom: '2026-12-01', intervalWeeks: 1, startMin: 480, endMin: 540,
  } as Event;
  const out = expandOccurrences(
    [event],
    [{ id: 'x', eventId: 'e1', date: '2026-12-20', type: 'DELETED', createdAt: 0 }],
    '2026-12-20',
    '2026-12-27',
    { includeCancelled: true },
  );
  assert.deepEqual(out.map((o) => o.date), ['2026-12-27']);
});

const config = {
  enabled: true,
  startMin: 720,
  endMin: 780,
  label: 'Istirahat',
  fridaySpecialEnabled: true,
  fridayStartMin: 690,
  fridayEndMin: 780,
};

test('breakFor: Jumat memakai jam khusus, nonaktif berarti tidak ada', () => {
  assert.equal(breakFor('2026-12-25', config)?.startMin, 690);
  assert.equal(breakFor('2026-12-24', config)?.startMin, 720);
  assert.equal(breakFor('2026-12-24', { ...config, enabled: false }), null);
});

test('buildAgenda: urut jam, jeda hanya bila ada jadwal', () => {
  const due = new Date(2026, 11, 20, 9, 0).getTime();
  const slot = { startMin: 720, endMin: 780, label: 'Istirahat' };
  const items = buildAgenda([{ startMin: 780 }, { startMin: 480 }], [{ dueAt: due }], slot);
  assert.deepEqual(items.map((i) => i.type), ['event', 'task', 'break', 'event']);
  assert.deepEqual(buildAgenda([], [{ dueAt: due }], slot).map((i) => i.type), ['task']);
});

test('shiftMonth: menjepit hari terakhir dan melewati tahun', () => {
  assert.equal(shiftMonth('2027-01-31', 1), '2027-02-28');
  assert.equal(shiftMonth('2026-12-20', 1), '2027-01-20');
  assert.equal(shiftMonth('2027-01-15', -1), '2026-12-15');
});

test('monthWeeks: tidak ada minggu kosong', () => {
  const weeks = monthWeeks(buildMonthGridMatrix('2026-12-20'));
  assert.equal(weeks.length, 5);
  assert.ok(weeks.every((w) => w.length === 7));
});
