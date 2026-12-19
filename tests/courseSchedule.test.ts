import test from 'node:test';
import assert from 'node:assert/strict';
import type { Course, Event, EventException } from '../src/domain/types.ts';
import {
  buildWeeklyCourseEvent,
  partitionCourseEvents,
  resolveCourseEndMin,
} from '../src/domain/courseSchedule.ts';

const course: Course = {
  id: 'c-test-1',
  semesterId: 'sem-5',
  name: 'Struktur Data & Algoritma',
  code: 'IF2101',
  lecturer: 'Dr. Bambang Sutedjo, M.Kom.',
  className: 'Kelas A · Lab 2',
  credits: 3,
  colorKey: 'periwinkle',
  sortOrder: 10,
  createdAt: 1000,
  updatedAt: 1000,
};

const semester = { startDate: '2026-09-01', endDate: '2027-01-31' };
const now = new Date(2026, 10, 19, 12).getTime(); // 19 Nov 2026, siang lokal

test('courseSchedule: durasi selesai = SKS x 50 menit', () => {
  assert.equal(resolveCourseEndMin(480, 2), 580); // 08:00 -> 09:40
  assert.equal(resolveCourseEndMin(480, 3), 630); // 08:00 -> 10:30
  assert.equal(resolveCourseEndMin(1140, 6), 1440); // 19:00 -> 24:00, pas batas
});

test('courseSchedule: menolak jadwal yang melewati 24:00 atau input tidak valid', () => {
  assert.throws(() => resolveCourseEndMin(1141, 6), /melewati 24:00/);
  assert.throws(() => resolveCourseEndMin(1440, 2), /Jam mulai tidak valid/);
  assert.throws(() => resolveCourseEndMin(480, 0), /Bobot SKS tidak valid/);
});

test('courseSchedule: event mingguan memakai weekday + validFrom yang benar', () => {
  const event = buildWeeklyCourseEvent({
    course,
    schedule: { weekday: 4, startMin: 480 },
    semester,
    now,
  });

  assert.equal(event.weekday, 4);
  assert.equal(event.repeat, 'WEEKLY');
  assert.equal(event.intervalWeeks, 1);
  assert.equal(event.validFrom, '2026-11-19'); // hari ini, lebih baru dari awal semester
  assert.equal(event.validUntil, '2027-01-31');
  assert.equal(event.startMin, 480);
  assert.equal(event.endMin, 630);
  assert.equal(event.courseId, course.id);
  assert.equal(event.title, course.name);
  assert.equal(event.room, course.className);
});

test('courseSchedule: validFrom mengikuti awal semester bila semester belum mulai', () => {
  const event = buildWeeklyCourseEvent({
    course,
    schedule: { weekday: 1, startMin: 600 },
    semester: { startDate: '2027-02-01', endDate: '2027-06-30' },
    now,
  });

  assert.equal(event.validFrom, '2027-02-01');
  assert.equal(event.validUntil, '2027-06-30');
});

test('courseSchedule: menolak hari tidak valid dan semester yang sudah berakhir', () => {
  assert.throws(
    () => buildWeeklyCourseEvent({ course, schedule: { weekday: 0, startMin: 480 }, semester, now }),
    /Hari kuliah tidak valid/
  );
  assert.throws(
    () => buildWeeklyCourseEvent({ course, schedule: { weekday: 8, startMin: 480 }, semester, now }),
    /Hari kuliah tidak valid/
  );
  assert.throws(
    () =>
      buildWeeklyCourseEvent({
        course,
        schedule: { weekday: 1, startMin: 480 },
        semester: { startDate: '2026-09-01', endDate: '2026-01-01' },
        now,
      }),
    /Semester sudah berakhir/
  );
});

test('partitionCourseEvents: memisahkan jadwal rutin, ujian mendatang, dan riwayat ujian/praktikum/eksepsi', () => {
  const baseEvent = {
    semesterId: 'sem-5',
    courseId: course.id,
    createdAt: 1000,
    updatedAt: 1000,
  };
  const events: Event[] = [
    {
      ...baseEvent,
      id: 'ev-lecture',
      kind: 'LECTURE',
      title: 'Struktur Data',
      repeat: 'WEEKLY',
      weekday: 1,
      intervalWeeks: 1,
      startMin: 480,
      endMin: 630,
    },
    {
      ...baseEvent,
      id: 'ev-practicum-weekly',
      kind: 'PRACTICUM',
      title: 'Praktikum Struktur Data',
      repeat: 'WEEKLY',
      weekday: 3,
      intervalWeeks: 1,
      startMin: 780,
      endMin: 900,
    },
    {
      ...baseEvent,
      id: 'ev-exam-upcoming',
      kind: 'EXAM',
      title: 'Ujian Akhir Semester',
      repeat: 'NONE',
      date: '2026-11-25',
      intervalWeeks: 1,
      startMin: 540,
      endMin: 660,
      room: 'Aula A',
    },
    {
      ...baseEvent,
      id: 'ev-exam-past',
      kind: 'EXAM',
      title: 'Ujian Tengah Semester',
      repeat: 'NONE',
      date: '2026-11-10',
      intervalWeeks: 1,
      startMin: 540,
      endMin: 660,
      room: 'R.204',
    },
    {
      ...baseEvent,
      id: 'ev-practicum-past',
      kind: 'PRACTICUM',
      title: 'Responsi Modul 1',
      repeat: 'NONE',
      date: '2026-11-19', // hari ini, selesai 10:00 (now = 12:00)
      intervalWeeks: 1,
      startMin: 540,
      endMin: 600,
    },
  ];
  const exceptions: EventException[] = [
    {
      id: 'exc-1',
      eventId: 'ev-lecture',
      date: '2026-11-16',
      type: 'CANCELLED',
      note: 'Dosen berhalangan',
      createdAt: 1000,
    },
  ];

  const result = partitionCourseEvents(events, exceptions, now);

  assert.deepEqual(
    result.routineSchedules.map((e) => e.id),
    ['ev-lecture', 'ev-practicum-weekly']
  );
  assert.deepEqual(
    result.upcomingExams.map((e) => e.id),
    ['ev-exam-upcoming']
  );
  assert.deepEqual(
    result.historyItems.map((h) => ({ id: h.id, status: h.status })),
    [
      { id: 'ev-practicum-past', status: 'COMPLETED' },
      { id: 'exc-1', status: 'CANCELLED' },
      { id: 'ev-exam-past', status: 'COMPLETED' },
    ]
  );
});
