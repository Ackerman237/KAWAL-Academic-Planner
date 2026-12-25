import test from 'node:test';
import assert from 'node:assert/strict';
import { isScheduleDone, setScheduleDone } from '../src/domain/scheduleActive.ts';
import { expandOccurrences } from '../src/domain/occurrences.ts';
import type { Event } from '../src/domain/types.ts';

// Kamis 08.00-10.30, semester sampai akhir Januari.
const event = {
  id: 'e1',
  repeat: 'WEEKLY',
  weekday: 4,
  intervalWeeks: 1,
  validFrom: '2026-12-01',
  validUntil: '2027-01-31',
  startMin: 480,
  endMin: 630,
} as Event;
const end = '2027-01-31';
const dates = (e: Event) => expandOccurrences([e], [], '2026-12-17', '2026-12-31').map((o) => o.date);

test('jadwal selesai menyimpan yang sudah lewat dan bisa dijalankan lagi', () => {
  const before = setScheduleDone(event, true, end, { today: '2026-12-24', minutes: 420, time: 1 });
  assert.deepEqual(dates(before), ['2026-12-17']);
  assert.equal(isScheduleDone(before, end, '2026-12-24'), true);

  const after = setScheduleDone(event, true, end, { today: '2026-12-24', minutes: 700, time: 1 });
  assert.deepEqual(dates(after), ['2026-12-17', '2026-12-24']);
  assert.equal(isScheduleDone(after, end, '2026-12-24'), true);

  const again = setScheduleDone(before, false, end, { today: '2026-12-25', minutes: 0, time: 2 });
  assert.equal(isScheduleDone(again, end, '2026-12-25'), false);
  assert.deepEqual(dates(again), ['2026-12-17', '2026-12-24', '2026-12-31']);
});

test('jadwal yang masih berlaku tidak dianggap selesai', () => {
  assert.equal(isScheduleDone(event, end, '2026-12-24'), false);
  assert.equal(isScheduleDone(event, end, end), false);
  assert.equal(isScheduleDone({ ...event, validUntil: undefined }, undefined, '2026-12-24'), false);
});
