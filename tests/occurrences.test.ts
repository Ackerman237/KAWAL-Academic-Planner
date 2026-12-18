import test from 'node:test';
import assert from 'node:assert/strict';
import { expandOccurrences } from '../src/domain/occurrences.ts';
import type { Event, EventException } from '../src/domain/types.ts';

test('expandOccurrences: expands standard weekly event', () => {
  const lecture: Event = {
    id: 'evt-1',
    semesterId: 'sem-1',
    kind: 'LECTURE',
    title: 'Struktur Data',
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    validFrom: '2026-11-02',
    validUntil: '2026-11-30',
    startMin: 450, // 07:30
    endMin: 550,   // 09:10
    room: 'C 2.04',
    createdAt: 0,
    updatedAt: 0,
  };

  // Rentang 2 minggu: 16 Nov s/d 29 Nov 2026 (Senin: 16 Nov, 23 Nov)
  const results = expandOccurrences([lecture], [], '2026-11-16', '2026-11-29');

  assert.equal(results.length, 2);
  assert.equal(results[0]?.date, '2026-11-16');
  assert.equal(results[0]?.startMin, 450);
  assert.equal(results[1]?.date, '2026-11-23');
});

test('expandOccurrences: respects bi-weekly interval (intervalWeeks = 2)', () => {
  const lab: Event = {
    id: 'evt-lab',
    semesterId: 'sem-1',
    kind: 'PRACTICUM',
    title: 'Praktikum Pemrograman Web',
    repeat: 'WEEKLY',
    weekday: 3, // Rabu
    intervalWeeks: 2,
    validFrom: '2026-11-02', // Minggu 0: Rabu 2026-11-04 (aktif), Minggu 1: 11-11 (skip), Minggu 2: 11-18 (aktif)
    validUntil: '2026-11-30',
    startMin: 780, // 13:00
    endMin: 930,   // 15:30
    createdAt: 0,
    updatedAt: 0,
  };

  const results = expandOccurrences([lab], [], '2026-11-02', '2026-11-22');

  // Harus ada tanggal 2026-11-04 dan 2026-11-18 (tanggal 2026-11-11 dilewati)
  assert.equal(results.length, 2);
  assert.equal(results[0]?.date, '2026-11-04');
  assert.equal(results[1]?.date, '2026-11-18');
});

test('expandOccurrences: handles CANCELLED and MOVED exceptions correctly', () => {
  const lecture: Event = {
    id: 'evt-algo',
    semesterId: 'sem-1',
    kind: 'LECTURE',
    title: 'Algoritma',
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    validFrom: '2026-11-02',
    validUntil: '2026-11-30',
    startMin: 450,
    endMin: 550,
    room: 'Lab A',
    createdAt: 0,
    updatedAt: 0,
  };

  const exceptions: EventException[] = [
    // Senin 16 Nov dibatalkan
    {
      id: 'exc-1',
      eventId: 'evt-algo',
      date: '2026-11-16',
      type: 'CANCELLED',
      createdAt: 0,
    },
    // Senin 23 Nov dipindah ke Kamis 26 Nov jam 10:00 (600) di Lab B
    {
      id: 'exc-2',
      eventId: 'evt-algo',
      date: '2026-11-23',
      type: 'MOVED',
      newDate: '2026-11-26',
      newStartMin: 600,
      newEndMin: 700,
      newRoom: 'Lab B',
      createdAt: 0,
    },
  ];

  const results = expandOccurrences([lecture], exceptions, '2026-11-16', '2026-11-30');

  // Tanggal 16 dibatalkan (hilang)
  // Tanggal 23 dipindahkan ke tanggal 26
  // Tanggal 30 tetap jalan
  assert.equal(results.length, 2);

  // Kemunculan pertama adalah yang dipindah: Kamis 26 Nov
  assert.equal(results[0]?.date, '2026-11-26');
  assert.equal(results[0]?.startMin, 600);
  assert.equal(results[0]?.room, 'Lab B');
  assert.equal(results[0]?.isMoved, true);

  // Kemunculan kedua adalah Senin 30 Nov normal
  assert.equal(results[1]?.date, '2026-11-30');
  assert.equal(results[1]?.startMin, 450);
  assert.equal(results[1]?.room, 'Lab A');
});

test('expandOccurrences: includes one-off event (repeat = NONE)', () => {
  const exam: Event = {
    id: 'evt-exam',
    semesterId: 'sem-1',
    kind: 'EXAM',
    title: 'UTS Basis Data',
    repeat: 'NONE',
    date: '2026-11-20',
    intervalWeeks: 1,
    startMin: 480, // 08:00
    endMin: 600,   // 10:00
    room: 'Ruang Ujian 1',
    createdAt: 0,
    updatedAt: 0,
  };

  const results = expandOccurrences([exam], [], '2026-11-16', '2026-11-22');
  assert.equal(results.length, 1);
  assert.equal(results[0]?.date, '2026-11-20');
  assert.equal(results[0]?.startMin, 480);
});
