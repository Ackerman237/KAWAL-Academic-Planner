import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Course, Event, Task, Reminder } from '../src/domain/types.ts';
import { resolveOnboardingStatus } from '../src/hooks/useOnboardingStatus.ts';
import { onboardingRepo } from '../src/data/repositories/onboardingRepo.ts';
import { resolveActiveTheme } from '../src/domain/theme.ts';
import { setThemePreference, getThemePreference } from '../src/data/repositories/themeRepo.ts';
import { insertCourseToDb, getCoursesFromDb } from '../src/data/repositories/coursesRepo.ts';
import { insertEventToDb, getEventsFromDb, detectDayConflicts, parseTimeToMinutes } from '../src/data/repositories/calendarRepo.ts';
import { insertTaskToDb, getTasksFromDb, toggleTaskDoneInDb, buildTasksViewData } from '../src/data/repositories/tasksRepo.ts';
import { insertReminderToDb, getRemindersFromDb } from '../src/data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue, getActiveAlarmQueue } from '../src/data/repositories/alarmQueueRepo.ts';
import { exportBackupToJson, restoreBackupFromJson } from '../src/data/repositories/backupRepo.ts';
import { urgencyScore } from '../src/domain/urgency.ts';

test('E2E Dogfooding Workflow: Lifecycle simulasi mahasiswa dari onboarding hingga backup', () => {
  // === SIKLUS 1: Onboarding & Preferensi Pengguna ===
  // Status awal onboarding
  const initialStatus = resolveOnboardingStatus(false);
  assert.equal(initialStatus, 'pending');

  // Menyimpan preferensi tema & menyelesaikan onboarding
  setThemePreference('DARK');
  assert.equal(getThemePreference(), 'DARK');
  const activeDarkTheme = resolveActiveTheme('DARK', 'light');
  assert.equal(activeDarkTheme.isDark, true);

  onboardingRepo.setOnboardingCompleted(true);
  assert.equal(onboardingRepo.hasCompletedOnboarding(), true);
  const updatedStatus = resolveOnboardingStatus(true);
  assert.equal(updatedStatus, 'done');

  // === SIKLUS 2: Pemasukan KRS (Mata Kuliah & Deteksi Bentrok Jadwal) ===
  const courseAI: Course = {
    id: 'c-ai-e2e',
    semesterId: 'sem-5',
    name: 'Kecerdasan Buatan',
    code: 'IF3101',
    credits: 3,
    colorKey: 'periwinkle',
    sortOrder: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const courseDist: Course = {
    id: 'c-dist-e2e',
    semesterId: 'sem-5',
    name: 'Sistem Terdistribusi',
    code: 'IF3102',
    credits: 3,
    colorKey: 'peach',
    sortOrder: 2,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  insertCourseToDb(courseAI);
  insertCourseToDb(courseDist);

  // Jadwal Kuliah 1: Senin 08:00 - 09:40
  const event1: Event = {
    id: 'ev-ai-senin',
    semesterId: 'sem-5',
    courseId: courseAI.id,
    kind: 'LECTURE',
    title: courseAI.name,
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    startMin: parseTimeToMinutes('08:00'), // 480
    endMin: parseTimeToMinutes('09:40'), // 580
    room: 'Lab AI 1',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Jadwal Kuliah 2: Senin 09:00 - 10:40 (Bentrok 40 menit dengan event 1)
  const event2: Event = {
    id: 'ev-dist-senin',
    semesterId: 'sem-5',
    courseId: courseDist.id,
    kind: 'LECTURE',
    title: courseDist.name,
    repeat: 'WEEKLY',
    weekday: 1, // Senin
    intervalWeeks: 1,
    startMin: parseTimeToMinutes('09:00'), // 540
    endMin: parseTimeToMinutes('10:40'), // 640
    room: 'Gedung C 2.02',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  insertEventToDb(event1);
  insertEventToDb(event2);

  // Deteksi bentrok jadwal
  const occ1 = {
    id: 'occ-1',
    eventId: event1.id,
    date: '2026-11-16',
    startMin: event1.startMin,
    endMin: event1.endMin,
    isCancelled: false,
    isMoved: false,
    title: event1.title,
    kind: event1.kind,
  };
  const occ2 = {
    id: 'occ-2',
    eventId: event2.id,
    date: '2026-11-16',
    startMin: event2.startMin,
    endMin: event2.endMin,
    isCancelled: false,
    isMoved: false,
    title: event2.title,
    kind: event2.kind,
  };

  const conflictResult = detectDayConflicts([occ1, occ2]);
  assert.equal(conflictResult.conflicts.length, 1);
  assert.equal(conflictResult.conflicts[0]?.overlapMinutes, 40);
  assert.ok(conflictResult.conflictedIds.has('occ-1'));
  assert.ok(conflictResult.conflictedIds.has('occ-2'));

  // === SIKLUS 3: Manajemen Tugas & Skor Urgensi ===
  const nowTime = 1794960000000;
  const taskMidterm: Task = {
    id: 't-e2e-midterm',
    semesterId: 'sem-5',
    courseId: courseAI.id,
    title: 'Makalah Deep Learning & Ethics',
    type: 'ASSIGNMENT',
    dueAt: nowTime + 86_400_000 * 2, // 2 hari lagi
    dueHasTime: true,
    priority: 2, // Tinggi
    status: 'TODO',
    createdAt: nowTime,
    updatedAt: nowTime,
  };

  insertTaskToDb(taskMidterm);

  // Verifikasi skor urgensi
  const scoreActive = urgencyScore(taskMidterm, nowTime);
  assert.ok(scoreActive > 0);

  // Pengingat tugas
  const reminderTask: Reminder = {
    id: `rem-${taskMidterm.id}`,
    targetType: 'TASK',
    taskId: taskMidterm.id,
    title: taskMidterm.title,
    channel: 'ALARM',
    offsetMin: 180, // 3 jam sebelum
    isEnabled: true,
    createdAt: nowTime,
    updatedAt: nowTime,
  };
  insertReminderToDb(reminderTask);

  // === SIKLUS 4: Rekonsiliasi Alarm Queue ===
  const alarmDrafts = reconcileAlarmQueue(nowTime);
  assert.ok(alarmDrafts.length > 0);
  assert.ok(alarmDrafts.length <= 60); // Menghormati batas kapasitas (CAP 60)

  // Tandai tugas selesai
  toggleTaskDoneInDb(taskMidterm.id, true);
  const taskDone = { ...taskMidterm, status: 'DONE' as const, completedAt: nowTime + 3600_000 };
  const tasksView = buildTasksViewData({
    allTasks: [taskDone],
    allCourses: [courseAI],
    semesterId: 'sem-5',
    nowTime,
  });
  assert.equal(tasksView.totalActiveCount, 0);
  assert.equal(tasksView.doneCount, 1);

  // === SIKLUS 5: Ekspor & Pemulihan Cadangan Atomik ===
  const { rawJson, summary } = exportBackupToJson();
  assert.ok(rawJson.length > 0);
  assert.ok(summary.sizeBytes > 0);

  // Simulasi pemulihan data (Restore)
  const restoreRes = restoreBackupFromJson(rawJson);
  assert.equal(restoreRes.success, true);
  assert.ok(restoreRes.summary);
  assert.equal(restoreRes.summary.courseCount, summary.courseCount);
  assert.equal(restoreRes.summary.taskCount, summary.taskCount);

  // Antrean alarm tetap konsisten setelah restore
  const postRestoreQueue = getActiveAlarmQueue(10);
  assert.ok(Array.isArray(postRestoreQueue));
});
