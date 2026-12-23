import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakFor, buildAgenda, monthWeeks, shiftMonth } from '../../src/domain/agenda.ts';
import { buildMonthGridMatrix } from '../../src/domain/time.ts';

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
