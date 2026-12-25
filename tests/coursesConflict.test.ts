import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCoursesViewData } from '../src/data/repositories/coursesRepo.ts';
import type { Course, Event } from '../src/domain/types.ts';

function makeCourse(id: string, name: string): Course {
  return {
    id,
    semesterId: 'sem1',
    name,
    credits: 3,
    colorKey: 'periwinkle',
    sortOrder: 10,
    createdAt: 0,
    updatedAt: 0,
  };
}

function makeWeeklyEvent(id: string, courseId: string, title: string, weekday: number, startMin: number, endMin: number): Event {
  return {
    id,
    semesterId: 'sem1',
    courseId,
    kind: 'LECTURE',
    title,
    repeat: 'WEEKLY',
    weekday,
    intervalWeeks: 1,
    validFrom: '2026-09-01',
    startMin,
    endMin,
    createdAt: 0,
    updatedAt: 0,
  };
}

test('buildCoursesViewData: detects 3 conflicting courses and marks each isConflicted', () => {
  const courses = [
    makeCourse('c1', 'Algoritma'),
    makeCourse('c2', 'Basis Data'),
    makeCourse('c3', 'Jaringan'),
    makeCourse('c4', 'Etika Profesi'),
  ];
  const events = [
    makeWeeklyEvent('e1', 'c1', 'Algoritma', 1, 480, 580),
    makeWeeklyEvent('e2', 'c2', 'Basis Data', 1, 480, 580),
    makeWeeklyEvent('e3', 'c3', 'Jaringan', 1, 480, 580),
    makeWeeklyEvent('e4', 'c4', 'Etika Profesi', 2, 480, 580),
  ];

  const view = buildCoursesViewData({
    allCourses: courses,
    allEvents: events,
    allTasks: [],
    semesterId: 'sem1',
  });

  assert.equal(view.conflictCount, 3);
  assert.equal(view.courses.find((c) => c.id === 'c1')?.isConflicted, true);
  assert.equal(view.courses.find((c) => c.id === 'c2')?.isConflicted, true);
  assert.equal(view.courses.find((c) => c.id === 'c3')?.isConflicted, true);
  assert.equal(view.courses.find((c) => c.id === 'c4')?.isConflicted, false);
});
