import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandOccurrences } from '../../src/domain/occurrences.ts';
import {
  buildMoveException,
  examCourseName,
  isSameSession,
  findMoveClashes,
  isOnlineRoom,
  joinCancelNote,
  onlinePlatform,
  onlineRoom,
  splitCancelNote,
} from '../../src/domain/session.ts';
import type { Event } from '../../src/domain/types.ts';

// 2026-12-21 adalah hari Senin.
const weekly = (id: string, startMin: number, endMin: number): Event => ({
  id,
  semesterId: 's',
  kind: 'LECTURE',
  title: id,
  room: 'Lab 3.2',
  repeat: 'WEEKLY',
  weekday: 1,
  intervalWeeks: 1,
  validFrom: '2026-12-07',
  startMin,
  endMin,
  createdAt: 0,
  updatedAt: 0,
});

const events = [weekly('a', 480, 580), weekly('b', 780, 880)];
const first = expandOccurrences([events[0]!], [], '2026-12-21', '2026-12-21')[0]!;

test('ruang online menyimpan platform di dalam nama ruang', () => {
  assert.equal(onlineRoom(' Zoom '), 'Online · Zoom');
  assert.equal(onlineRoom(''), 'Online');
  assert.equal(onlinePlatform('Online · Zoom'), 'Zoom');
  assert.ok(isOnlineRoom('Online'));
  assert.ok(!isOnlineRoom('Online Lab'));
});

test('alasan batal dan catatan tambahan bisa dipisah lagi', () => {
  assert.deepEqual(splitCancelNote(joinCancelNote('Libur', ' kuis ')), { reason: 'Libur', extra: 'kuis' });
  assert.deepEqual(splitCancelNote('Libur'), { reason: 'Libur', extra: '' });
});

test('pertemuan yang dipindah membawa jadwal asal dan bisa dipindah ulang', () => {
  const exc = buildMoveException(first, { date: '2026-12-23', startMin: 600, endMin: 700, room: 'R. 1' }, 1);
  const week = expandOccurrences(events, [exc], '2026-12-21', '2026-12-27');
  const moved = week.find((o) => o.isMoved)!;
  assert.equal(moved.date, '2026-12-23');
  assert.equal(moved.originalDate, '2026-12-21');
  assert.equal(moved.originalRoom, 'Lab 3.2');
  assert.ok(!week.some((o) => o.eventId === 'a' && o.date === '2026-12-21'));

  const again = buildMoveException(moved, { date: '2026-12-24', startMin: 600, endMin: 700 }, 2);
  assert.equal(again.id, exc.id);
  assert.equal(again.date, '2026-12-21');
});

test('bentrok dicek di tanggal tujuan tanpa menghitung diri sendiri', () => {
  const target = (startMin: number) => ({ date: '2026-12-21', startMin, endMin: startMin + 100 });
  assert.deepEqual(findMoveClashes(events, [], first, target(500)), []);
  assert.deepEqual(findMoveClashes(events, [], first, target(800)).map((o) => o.eventId), ['b']);
});

test('pindah tanpa perubahan dikenali, dan nama matkul ujian hanya muncul bila perlu', () => {
  const occ = { eventId: 'e', date: '2026-12-25', startMin: 480, endMin: 580, room: 'Lab' } as never;
  assert.equal(isSameSession(occ, { date: '2026-12-25', startMin: 480, endMin: 580, room: 'Lab ', note: '' }), true);
  assert.equal(isSameSession(occ, { date: '2026-12-25', startMin: 480, endMin: 580, room: 'Lab', note: 'bawa laptop' }), false);
  assert.equal(isSameSession(occ, { date: '2026-12-26', startMin: 480, endMin: 580, room: 'Lab' }), false);
  assert.equal(examCourseName('EXAM', 'UTS', 'Basis Data'), 'Basis Data');
  assert.equal(examCourseName('EXAM', 'UTS basis data', 'Basis Data'), undefined);
  assert.equal(examCourseName('LECTURE', 'UTS', 'Basis Data'), undefined);
});

test('tautan kelas online ikut tersimpan dan terhitung sebagai perubahan', () => {
  const target = { date: '2026-12-21', startMin: 480, endMin: 580, room: 'Online', link: 'https://meet.google.com/abc' };
  const occ = { eventId: 'e', date: '2026-12-21', startMin: 480, endMin: 580, room: 'Online', isMoved: true };
  assert.equal(buildMoveException(occ as never, target, 1).newLink, target.link);
  assert.equal(isSameSession(occ as never, target), false);
  assert.equal(isSameSession({ ...occ, exceptionLink: target.link } as never, target), true);
});