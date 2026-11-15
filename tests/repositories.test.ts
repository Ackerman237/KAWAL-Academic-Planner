import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHomeViewData } from '../src/data/repositories/homeRepo.ts';
import { paginateCompletedTasks } from '../src/data/repositories/tasksRepo.ts';
import type { Course, Event, Task } from '../src/domain/types.ts';

test('buildHomeViewData: orchestrates home screen data without N+1 loops', () => {
  const semesterId = 'sem-5';
  const todayStr = '2026-11-16'; // Senin
  const nowTime = 1_700_000_000_000;
  const currentMinutesInDay = 480; // 08:00 WIB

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
      weekday: 1, // Senin
      intervalWeeks: 1,
      validFrom: '2026-11-02',
      validUntil: '2026-11-30',
      startMin: 450, // 07:30
      endMin: 550,   // 09:10 (sedang berlangsung saat jam 08:00 / 480 min)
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
      startMin: 600, // 10:00
      endMin: 700,   // 11:40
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
      dueAt: nowTime - 3_600_000, // terlambat 1 jam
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

  // 1. Jadwal hari ini
  assert.equal(homeData.todayOccurrences.length, 2);
  assert.equal(homeData.todayOccurrences[0]?.courseName, 'Struktur Data & Algoritma');
  assert.equal(homeData.todayOccurrences[0]?.courseColorKey, 'periwinkle');
  assert.equal(homeData.todayOccurrences[0]?.isOngoing, true); // 08:00 di antara 07:30 - 09:10
  assert.equal(homeData.todayOccurrences[1]?.isOngoing, false);

  // 2. Tugas terlambat
  assert.equal(homeData.overdueTasks.length, 1);
  assert.equal(homeData.overdueTasks[0]?.id, 't-overdue');

  // 3. Tenggat terdekat (diurutkan berdasarkan urgensi)
  assert.equal(homeData.nearestTasks.length, 2);
  assert.equal(homeData.nearestTasks[0]?.id, 't-overdue'); // skor > 10.000
  assert.ok((homeData.nearestTasks[0]?.urgency ?? 0) > (homeData.nearestTasks[1]?.urgency ?? 0));

  // 4. Dot kalender mingguan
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
    completedAt: 1000 + i * 100, // 1000, 1100, ..., 1900
    createdAt: 0,
    updatedAt: 0,
  }));

  // Ambil halaman pertama dengan limit 3 (paling baru duluan: 1900, 1800, 1700)
  const page1 = paginateCompletedTasks(tasks, semesterId, undefined, 3);
  assert.equal(page1.items.length, 3);
  assert.equal(page1.items[0]?.completedAt, 1900);
  assert.equal(page1.items[2]?.completedAt, 1700);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.nextCursor, 1600);

  // Ambil halaman kedua menggunakan nextCursor
  const page2 = paginateCompletedTasks(tasks, semesterId, page1.nextCursor, 3);
  assert.equal(page2.items.length, 3);
  assert.equal(page2.items[0]?.completedAt, 1500);
});
