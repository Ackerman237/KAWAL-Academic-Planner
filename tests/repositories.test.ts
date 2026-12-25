import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHomeViewData } from '../src/data/repositories/homeRepo.ts';
import {
  buildTasksViewData,
  paginateCompletedTasks,
  insertTaskSeriesToDb,
} from '../src/data/repositories/tasksRepo.ts';
import {
  buildCoursesViewData,
  insertCourseToDb,
  deleteCourseInDb,
} from '../src/data/repositories/coursesRepo.ts';
import type { Course, Event, Task } from '../src/domain/types.ts';

test('buildHomeViewData: orchestrates home screen data without N+1 loops', () => {
  const semesterId = 'sem-5';
  const todayStr = '2026-11-16';
  const nowTime = 1_700_000_000_000;
  const currentMinutesInDay = 480;

  const courses: Course[] = [
    {
      id: 'c-1',
      semesterId,
      name: 'Struktur Data & Algoritma',
      credits: 3,
      colorKey: 'periwinkle',
      sortOrder: 1,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'c-2',
      semesterId,
      name: 'Basis Data',
      credits: 3,
      colorKey: 'peach',
      sortOrder: 2,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const events: Event[] = [
    {
      id: 'e-1',
      semesterId,
      courseId: 'c-1',
      kind: 'LECTURE',
      title: 'Struktur Data & Algoritma',
      room: 'Gedung C 2.04',
      repeat: 'WEEKLY',
      weekday: 1,
      intervalWeeks: 1,
      validFrom: '2026-11-02',
      validUntil: '2026-11-30',
      startMin: 450,
      endMin: 550,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e-2',
      semesterId,
      courseId: 'c-2',
      kind: 'LECTURE',
      title: 'Basis Data',
      room: 'Gedung B 1.01',
      repeat: 'WEEKLY',
      weekday: 1,
      intervalWeeks: 1,
      validFrom: '2026-11-02',
      validUntil: '2026-11-30',
      startMin: 600,
      endMin: 700,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const tasks: Task[] = [
    {
      id: 't-overdue',
      semesterId,
      courseId: 'c-1',
      title: 'Tugas Terlambat 1',
      type: 'ASSIGNMENT',
      dueAt: nowTime - 3_600_000,
      dueHasTime: true,
      priority: 2,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 't-future',
      semesterId,
      courseId: 'c-2',
      title: 'Tugas Masa Depan',
      type: 'PROJECT',
      dueAt: nowTime + 24 * 3_600_000,
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const homeData = buildHomeViewData({
    allCourses: courses,
    allEvents: events,
    allExceptions: [],
    allTasks: tasks,
    semesterId,
    todayStr,
    nowTime,
    currentMinutesInDay,
  });

  assert.equal(homeData.todayOccurrences.length, 2);
  assert.equal(homeData.todayOccurrences[0]?.courseName, 'Struktur Data & Algoritma');
  assert.equal(homeData.todayOccurrences[0]?.courseColorKey, 'periwinkle');
  assert.equal(homeData.todayOccurrences[0]?.isOngoing, true);
  assert.equal(homeData.todayOccurrences[1]?.isOngoing, false);

  assert.equal(homeData.overdueTasks.length, 1);
  assert.equal(homeData.overdueTasks[0]?.id, 't-overdue');

  assert.equal(homeData.nearestTasks.length, 2);
  assert.equal(homeData.nearestTasks[0]?.id, 't-overdue');
  assert.ok((homeData.nearestTasks[0]?.urgency ?? 0) > (homeData.nearestTasks[1]?.urgency ?? 0));

  assert.equal(homeData.weekDots['2026-11-16'], 2);
});

test('paginateCompletedTasks: correctly pages completed tasks with cursor', () => {
  const semesterId = 'sem-1';
  const tasks: Task[] = Array.from({ length: 10 }, (_, i) => ({
    id: `task-${i}`,
    semesterId,
    title: `Selesai ${i}`,
    type: 'ASSIGNMENT',
    dueAt: 1000,
    dueHasTime: true,
    priority: 1,
    status: 'DONE',
    completedAt: 1000 + i * 100,
    createdAt: 0,
    updatedAt: 0,
  }));

  const page1 = paginateCompletedTasks(tasks, semesterId, undefined, 3);
  assert.equal(page1.items.length, 3);
  assert.equal(page1.items[0]?.completedAt, 1900);
  assert.equal(page1.items[2]?.completedAt, 1700);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.nextCursor, 1600);

  const page2 = paginateCompletedTasks(tasks, semesterId, page1.nextCursor, 3);
  assert.equal(page2.items.length, 3);
  assert.equal(page2.items[0]?.completedAt, 1500);
});

test('buildTasksViewData: groups tasks by time horizon and urgency', () => {
  const semesterId = 'sem-5';
  const now = 1794877200000;

  const courses: Course[] = [
    {
      id: 'c-web',
      semesterId,
      name: 'Pemrograman Web',
      credits: 3,
      colorKey: 'peach',
      sortOrder: 1,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const tasks: Task[] = [
    {
      id: 't-1',
      semesterId,
      courseId: 'c-web',
      title: 'Tugas Overdue',
      type: 'ASSIGNMENT',
      dueAt: now - 86_400_000,
      dueHasTime: true,
      priority: 2,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 't-1b',
      semesterId,
      courseId: 'c-web',
      title: 'Tugas Telat Jam',
      type: 'ASSIGNMENT',
      dueAt: now - 5 * 3_600_000,
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 't-2',
      semesterId,
      courseId: 'c-web',
      title: 'Tugas Minggu Ini',
      type: 'ASSIGNMENT',
      dueAt: now + 2 * 86_400_000,
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 't-3',
      semesterId,
      courseId: 'c-web',
      title: 'Tugas Nanti',
      type: 'PROJECT',
      dueAt: now + 14 * 86_400_000,
      dueHasTime: true,
      priority: 0,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 't-done',
      semesterId,
      courseId: 'c-web',
      title: 'Tugas Selesai',
      type: 'ASSIGNMENT',
      dueAt: now - 2 * 86_400_000,
      dueHasTime: true,
      priority: 1,
      status: 'DONE',
      completedAt: now - 86_400_000,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const data = buildTasksViewData({
    allTasks: tasks,
    allCourses: courses,
    semesterId,
    nowTime: now,
  });

  assert.equal(data.totalActiveCount, 4);
  assert.equal(data.overdueTasks.length, 2);
  assert.equal(data.thisWeekTasks.length, 1);
  assert.equal(data.laterTasks.length, 1);
  assert.equal(data.doneTasks.length, 1);
  assert.ok(data.overdueTasks[0]?.overdueText?.includes('Terlambat'));
  assert.ok(data.overdueTasks[1]?.overdueText?.includes('jam'));
  assert.equal(data.overdueTasks[0]?.courseColorKey, 'peach');
});

test('buildCoursesViewData: aggregates credits, schedule summaries, and active tasks', () => {
  const semesterId = 'sem-5';

  const courses: Course[] = [
    {
      id: 'c-1',
      semesterId,
      name: 'Struktur Data & Algoritma',
      code: 'IF2101',
      className: 'Kelas A',
      credits: 3,
      colorKey: 'periwinkle',
      sortOrder: 1,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'c-2',
      semesterId,
      name: 'Basis Data',
      code: 'IF2108',
      className: 'Kelas B',
      credits: 4,
      colorKey: 'sky',
      sortOrder: 2,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const events: Event[] = [
    {
      id: 'e-1',
      semesterId,
      courseId: 'c-1',
      kind: 'LECTURE',
      title: 'Struktur Data',
      repeat: 'WEEKLY',
      weekday: 1,
      intervalWeeks: 1,
      startMin: 450,
      endMin: 550,
      room: 'Gedung C 2.04',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'e-2',
      semesterId,
      courseId: 'c-1',
      kind: 'LECTURE',
      title: 'Struktur Data Praktikum',
      repeat: 'WEEKLY',
      weekday: 4,
      intervalWeeks: 1,
      startMin: 600,
      endMin: 700,
      room: 'Gedung C 2.04',
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const tasks: Task[] = [
    {
      id: 't-1',
      semesterId,
      courseId: 'c-1',
      title: 'Tugas 1',
      type: 'ASSIGNMENT',
      dueAt: 1000,
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const result = buildCoursesViewData({
    allCourses: courses,
    allEvents: events,
    allTasks: tasks,
    semesterId,
  });

  assert.equal(result.totalCourses, 2);
  assert.equal(result.totalCredits, 7);
  assert.equal(result.courses.length, 2);
  assert.equal(result.courses[0]?.activeTaskCount, 1);
  assert.equal(result.courses[0]?.scheduleSummary, 'Sen 07:30 – 09:10 · Kam 10:00 – 11:40');
  assert.equal(result.courses[1]?.activeTaskCount, 0);
  assert.equal(result.courses[1]?.scheduleSummary, 'Jadwal belum diatur');

  // Jadwal yang ditandai selesai tidak lagi muncul di ringkasan.
  const summary = (allEvents: Event[], today: string) =>
    buildCoursesViewData({ allCourses: courses, allEvents, allTasks: [], semesterId, semesterEnd: '2027-01-31', today })
      .courses[0]?.scheduleSummary;
  const ended = events.map((e) => ({ ...e, validUntil: '2026-12-20' }));
  assert.equal(summary([ended[0]!, events[1]!], '2026-12-24'), 'Kam 10:00 – 11:40');
  assert.equal(summary(ended, '2026-12-24'), 'Selesai');
  const untilSemesterEnd = events.map((e) => ({ ...e, validUntil: '2027-01-31' }));
  assert.equal(summary(untilSemesterEnd, '2027-02-10'), 'Sen 07:30 – 09:10 · Kam 10:00 – 11:40');
});

test('coursesRepo: insertCourseToDb and deleteCourseInDb execute safely without uncaught errors', () => {
  const dummyCourse: Course = {
    id: 'c-test-99',
    semesterId: 'sem-5',
    name: 'Jaringan Komputer',
    code: 'IF2109',
    credits: 3,
    colorKey: 'lilac',
    sortOrder: 10,
    createdAt: 1000,
    updatedAt: 1000,
  };

  assert.doesNotThrow(() => {
    insertCourseToDb(dummyCourse);
    deleteCourseInDb(dummyCourse.id);
  });
});

test('tasksRepo: insertTaskSeriesToDb generates numbered tasks with consistent seriesId and intervals', () => {
  const baseTask: Task = {
    id: 't-base-1',
    semesterId: 'sem-5',
    courseId: 'c-1',
    title: 'Laporan Praktikum Modul 1',
    type: 'ASSIGNMENT',
    dueAt: 1_700_000_000_000,
    dueHasTime: true,
    priority: 1,
    status: 'TODO',
    createdAt: 1000,
    updatedAt: 1000,
  };

  const series = insertTaskSeriesToDb(baseTask, 4, 1);
  assert.equal(series.length, 4);
  assert.ok(series[0]?.seriesId);
  assert.equal(series[0]?.seriesId, series[1]?.seriesId);
  assert.equal(series[0]?.title, 'Laporan Praktikum Modul 1');
  assert.equal(series[1]?.title, 'Laporan Praktikum Modul 2');
  assert.equal(series[2]?.title, 'Laporan Praktikum Modul 3');
  assert.equal(series[3]?.title, 'Laporan Praktikum Modul 4');

  assert.equal(series[1]!.dueAt - series[0]!.dueAt, 7 * 86_400_000);
});



