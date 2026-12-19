import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Course, Event, EventException } from '../src/domain/types.ts';
import {
  buildCalendarViewData,
  detectDayConflicts,
  formatMinutesToTime,
  formatMonthYear,
  parseTimeToMinutes,
  insertEventToDb,
  deleteEventExceptionToDb,
} from '../src/data/repositories/calendarRepo.ts';

test('calendarRepo: formatting utilities work correctly', () => {
  assert.equal(formatMinutesToTime(420), '07:00');
  assert.equal(formatMinutesToTime(660), '11:00');
  assert.equal(formatMinutesToTime(700), '11:40');
  assert.equal(formatMonthYear('2026-11-19'), 'November 2026');
});

test('calendarRepo: detectDayConflicts finds overlapping schedule pairs', () => {
  const occ1 = {
    id: 'occ1',
    eventId: 'e1',
    date: '2026-11-19',
    startMin: 600, // 10:00
    endMin: 700, // 11:40
    isCancelled: false,
    isMoved: false,
    title: 'Struktur Data & Algoritma',
    kind: 'LECTURE' as const,
  };

  const occ2 = {
    id: 'occ2',
    eventId: 'e2',
    date: '2026-11-19',
    startMin: 660, // 11:00
    endMin: 750, // 12:30
    isCancelled: false,
    isMoved: false,
    title: 'Kelas Tambahan Logika',
    kind: 'LECTURE' as const,
  };

  const { conflicts, conflictedIds, summary } = detectDayConflicts([occ1, occ2]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0]?.overlapMinutes, 40);
  assert.ok(conflictedIds.has('occ1'));
  assert.ok(conflictedIds.has('occ2'));
  assert.ok(summary?.includes('11:00 - 11:40'));
  assert.ok(summary?.includes('Tumpang tindih 40 menit'));

  // Uji kasus jadwal bersambung tepat (back-to-back: tidak boleh dianggap bentrok)
  const occBackToBack = {
    id: 'occ3',
    eventId: 'e3',
    date: '2026-11-19',
    startMin: 700, // 11:40 (tepat saat occ1 selesai)
    endMin: 760, // 12:40
    isCancelled: false,
    isMoved: false,
    title: 'Kelas Berikutnya',
    kind: 'LECTURE' as const,
  };
  const b2bResult = detectDayConflicts([occ1, occBackToBack]);
  assert.equal(b2bResult.conflicts.length, 0);
  assert.equal(b2bResult.conflictedIds.size, 0);
});

test('buildCalendarViewData: creates week strip, counts, and flags conflicts', () => {
  const courses: Course[] = [
    {
      id: 'c1',
      semesterId: 'sem1',
      name: 'Struktur Data & Algoritma',
      code: 'IF2101',
      credits: 3,
      colorKey: 'periwinkle',
      sortOrder: 1,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const events: Event[] = [
    {
      id: 'e1',
      semesterId: 'sem1',
      courseId: 'c1',
      kind: 'LECTURE',
      title: 'Struktur Data & Algoritma',
      repeat: 'WEEKLY',
      weekday: 4, // Kamis (19 Nov 2026)
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 600, // 10:00
      endMin: 700, // 11:40
      room: 'Gedung C 2.04',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e2',
      semesterId: 'sem1',
      kind: 'LECTURE',
      title: 'Kelas Tambahan Logika Komputasi',
      repeat: 'NONE',
      date: '2026-11-19', // Kamis
      startMin: 660, // 11:00
      endMin: 750, // 12:30
      room: 'Gedung B 1.12',
      intervalWeeks: 1,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const exceptions: EventException[] = [];

  const viewData = buildCalendarViewData({
    allEvents: events,
    allExceptions: exceptions,
    allCourses: courses,
    selectedDate: '2026-11-19', // Kamis
  });

  assert.equal(viewData.monthTitle, 'November 2026');
  assert.equal(viewData.weekDays.length, 7);
  // Kamis should have conflict
  const thursday = viewData.weekDays.find((d) => d.dayName === 'Kam');
  assert.ok(thursday);
  assert.equal(thursday?.hasConflict, true);

  assert.equal(viewData.conflicts.length, 1);
  assert.ok(viewData.conflictSummary?.includes('40 menit'));
  assert.equal(viewData.dayOccurrences.length, 2);
  assert.equal(viewData.dayOccurrences[0]?.isConflicted, true);
  assert.equal(viewData.dayOccurrences[1]?.isConflicted, true);
});

test('buildCalendarViewData: includes cancelled events with isCancelled flag', () => {
  const events: Event[] = [
    {
      id: 'e-calc',
      semesterId: 'sem1',
      kind: 'LECTURE',
      title: 'Kalkulus II',
      repeat: 'WEEKLY',
      weekday: 3, // Rabu (18 Nov 2026)
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 480, // 08:00
      endMin: 580, // 09:40
      room: 'Ruang 302',
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const exceptions: EventException[] = [
    {
      id: 'exc-1',
      eventId: 'e-calc',
      date: '2026-11-18',
      type: 'CANCELLED',
      note: 'Dosen berhalangan hadir. Sesi pengganti akan diinfokan lebih lanjut.',
      createdAt: 0,
    },
  ];

  const viewData = buildCalendarViewData({
    allEvents: events,
    allExceptions: exceptions,
    allCourses: [],
    selectedDate: '2026-11-18',
  });

  assert.equal(viewData.dayOccurrences.length, 1);
  assert.equal(viewData.dayOccurrences[0]?.isCancelled, true);
  assert.equal(
    viewData.dayOccurrences[0]?.exceptionNote,
    'Dosen berhalangan hadir. Sesi pengganti akan diinfokan lebih lanjut.'
  );
  assert.equal(viewData.conflicts.length, 0);
});

test('buildCalendarViewData: filterKind CLASS combines LECTURE and PRACTICUM', () => {
  const events: Event[] = [
    {
      id: 'e-lec',
      semesterId: 'sem1',
      kind: 'LECTURE',
      title: 'Basis Data',
      repeat: 'WEEKLY',
      weekday: 3,
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 480,
      endMin: 580,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e-prac',
      semesterId: 'sem1',
      kind: 'PRACTICUM',
      title: 'Praktikum Basis Data',
      repeat: 'WEEKLY',
      weekday: 3,
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 600,
      endMin: 700,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e-exam',
      semesterId: 'sem1',
      kind: 'EXAM',
      title: 'UTS Basis Data',
      repeat: 'WEEKLY',
      weekday: 3,
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 780,
      endMin: 880,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e-pers',
      semesterId: 'sem1',
      kind: 'PERSONAL',
      title: 'Rapat Himpunan',
      repeat: 'WEEKLY',
      weekday: 3,
      intervalWeeks: 1,
      validFrom: '2026-11-01',
      validUntil: '2026-11-30',
      startMin: 960,
      endMin: 1020,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const viewData = buildCalendarViewData({
    allEvents: events,
    allExceptions: [],
    allCourses: [],
    selectedDate: '2026-11-18',
    filterKind: 'CLASS',
  });

  assert.deepEqual(
    viewData.dayOccurrences.map((o) => o.eventId),
    ['e-lec', 'e-prac']
  );
  assert.equal(viewData.kindCounts.LECTURE, 1);
  assert.equal(viewData.kindCounts.PRACTICUM, 1);
});

test('calendarRepo: parseTimeToMinutes parses HH:mm correctly and insertEventToDb runs safely', () => {
  assert.equal(parseTimeToMinutes('08:00'), 480);
  assert.equal(parseTimeToMinutes('09:40'), 580);
  assert.equal(parseTimeToMinutes('13:15'), 795);
  assert.equal(parseTimeToMinutes('invalid'), 0);

  const testEvent: Event = {
    id: 'test-ev-1',
    semesterId: 'sem-1',
    kind: 'PERSONAL',
    category: 'ORGANIZATION',
    title: 'Rapat BEM',
    repeat: 'WEEKLY',
    weekday: 1,
    intervalWeeks: 1,
    startMin: 480,
    endMin: 580,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  assert.doesNotThrow(() => {
    insertEventToDb(testEvent);
  });

  assert.doesNotThrow(() => {
    deleteEventExceptionToDb('non-existent-exc-id');
  });
});
