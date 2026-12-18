import test from 'node:test';
import assert from 'node:assert/strict';
import type { Course } from '../src/domain/types.ts';
import {
  buildWeeklyCourseEvent,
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
