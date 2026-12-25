import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activeTasksOfCourse,
  hasSearchResults,
  nextExamOfCourse,
  searchAcademic,
  type SearchSource,
} from '../src/domain/search.ts';
import type { Course, Event, Task } from '../src/domain/types.ts';

const course = { id: 'c1', semesterId: 's', name: 'Basis Data', lecturer: 'Dr. Rahmat', credits: 3, colorKey: 'periwinkle', sortOrder: 0, createdAt: 0, updatedAt: 0 } as Course;
const event = (patch: Partial<Event>): Event =>
  ({ id: 'e', semesterId: 's', courseId: 'c1', kind: 'LECTURE', title: 'Basis Data', repeat: 'WEEKLY', intervalWeeks: 1, startMin: 600, endMin: 700, createdAt: 0, updatedAt: 0, ...patch }) as Event;
const task = (patch: Partial<Task>): Task =>
  ({ id: 't', semesterId: 's', courseId: 'c1', title: 'Skema ERD', type: 'ASSIGNMENT', dueAt: 1, dueHasTime: true, priority: 1, status: 'TODO', createdAt: 0, updatedAt: 0, ...patch }) as Task;

const source: SearchSource = {
  courses: [course],
  events: [event({ room: 'R. 204' }), event({ id: 'x', kind: 'EXAM', title: 'UTS Basis Data', date: '2026-11-26' })],
  tasks: [task({}), task({ id: 'd', status: 'DONE' })],
};

test('pencarian kosong tidak memberi hasil', () => {
  assert.equal(hasSearchResults(searchAcademic('   ', source)), false);
});

test('nama mata kuliah menemukan tugas, matkul, jadwal, dan ujiannya', () => {
  const results = searchAcademic('basis', source);
  assert.equal(results.tasks.length, 2);
  assert.equal(results.courses.length, 1);
  assert.equal(results.schedule.length, 1);
  assert.equal(results.exams.length, 1);
});

test('dosen dan ruangan bisa dicari', () => {
  assert.equal(searchAcademic('rahmat', source).courses.length, 1);
  assert.equal(searchAcademic('204', source).schedule.length, 1);
});

test('ringkasan mata kuliah: tugas aktif dan ujian berikutnya', () => {
  assert.equal(activeTasksOfCourse(source.tasks, 'c1'), 1);
  assert.equal(nextExamOfCourse(source.events, 'c1', '2026-11-16')?.id, 'x');
  assert.equal(nextExamOfCourse(source.events, 'c1', '2026-12-01'), undefined);
});
