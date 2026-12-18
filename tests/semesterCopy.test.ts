import test from 'node:test';
import assert from 'node:assert/strict';
import { copySemesterPlan } from '../src/domain/semesterCopy.ts';
import type { Course, Event } from '../src/domain/types.ts';

test('copySemesterPlan: clones courses and maps event courseIds accurately', () => {
  const sourceCourses: Course[] = [
    {
      id: 'c-old-1',
      semesterId: 'sem-old',
      name: 'Algoritma Pemrograman',
      code: 'IF101',
      credits: 3,
      colorKey: 'periwinkle',
      sortOrder: 1,
      createdAt: 100,
      updatedAt: 100,
    },
  ];

  const sourceEvents: Event[] = [
    {
      id: 'ev-old-1',
      semesterId: 'sem-old',
      courseId: 'c-old-1',
      title: 'Kuliah Algoritma',
      weekday: 1,
      startMin: 480,
      endMin: 600,
      repeat: 'WEEKLY',
      intervalWeeks: 1,
      validFrom: '2026-02-01',
      validUntil: '2026-06-30',
      createdAt: 100,
      updatedAt: 100,
    },
    {
      id: 'ev-old-exam',
      semesterId: 'sem-old',
      courseId: 'c-old-1',
      title: 'Ujian Tengah Semester',
      weekday: 3,
      startMin: 540,
      endMin: 660,
      repeat: 'NONE',
      intervalWeeks: 1,
      validFrom: '2026-04-15',
      validUntil: '2026-04-15',
      createdAt: 100,
      updatedAt: 100,
    },
  ];

  const result = copySemesterPlan({
    sourceCourses,
    sourceEvents,
    targetSemesterId: 'sem-6',
    targetStartDate: '2027-02-01',
    targetEndDate: '2027-06-30',
    now: 5000,
  });

  // Verify Course
  assert.equal(result.courses.length, 1);
  const clonedCourse = result.courses[0];
  assert.equal(clonedCourse.semesterId, 'sem-6');
  assert.equal(clonedCourse.name, 'Algoritma Pemrograman');
  assert.equal(clonedCourse.createdAt, 5000);
  assert.equal(result.courseIdMap['c-old-1'], clonedCourse.id);

  // Verify Events: only WEEKLY event is copied, exam is ignored
  assert.equal(result.events.length, 1);
  const clonedEvent = result.events[0];
  assert.equal(clonedEvent.semesterId, 'sem-6');
  assert.equal(clonedEvent.courseId, clonedCourse.id);
  assert.equal(clonedEvent.validFrom, '2027-02-01');
  assert.equal(clonedEvent.validUntil, '2027-06-30');
  assert.equal(clonedEvent.repeat, 'WEEKLY');
});

test('copySemesterPlan: ignores soft-deleted courses and events', () => {
  const sourceCourses: Course[] = [
    {
      id: 'c-deleted',
      semesterId: 'sem-old',
      name: 'Deleted Course',
      credits: 2,
      colorKey: 'pink',
      sortOrder: 1,
      createdAt: 100,
      updatedAt: 100,
      deletedAt: 200,
    },
  ];

  const sourceEvents: Event[] = [
    {
      id: 'ev-deleted',
      semesterId: 'sem-old',
      courseId: 'c-deleted',
      title: 'Deleted Event',
      weekday: 2,
      startMin: 600,
      endMin: 720,
      repeat: 'WEEKLY',
      intervalWeeks: 1,
      validFrom: '2026-02-01',
      validUntil: '2026-06-30',
      createdAt: 100,
      updatedAt: 100,
      deletedAt: 200,
    },
  ];

  const result = copySemesterPlan({
    sourceCourses,
    sourceEvents,
    targetSemesterId: 'sem-target',
    targetStartDate: '2027-02-01',
    targetEndDate: '2027-06-30',
  });

  assert.equal(result.courses.length, 0);
  assert.equal(result.events.length, 0);
});
