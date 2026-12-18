import test from 'node:test';
import assert from 'node:assert/strict';
import { planAlarms } from '../src/domain/alarmPlan.ts';
import type { Reminder, Event, EventException, Task } from '../src/domain/types.ts';
import { BRAND } from '../src/config/brand.ts';

test('planAlarms: schedules task reminder with offset and excludes done/past tasks', () => {
  const now = 1_700_000_000_000;
  const oneHour = 3_600_000;

  const tasks: Task[] = [
    {
      id: 'task-active',
      semesterId: 'sem-1',
      title: 'Laporan Modul 4',
      type: 'REPORT',
      dueAt: now + 5 * oneHour, // 5 jam lagi
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'task-done',
      semesterId: 'sem-1',
      title: 'Tugas Sudah Selesai',
      type: 'ASSIGNMENT',
      dueAt: now + 5 * oneHour,
      dueHasTime: true,
      priority: 1,
      status: 'DONE', // Selesai: tidak boleh dibuatkan alarm
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'task-past',
      semesterId: 'sem-1',
      title: 'Tugas Kemarin',
      type: 'ASSIGNMENT',
      dueAt: now - oneHour, // Sudah lewat: tidak boleh dibuatkan alarm
      dueHasTime: true,
      priority: 1,
      status: 'TODO',
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const reminders: Reminder[] = [
    {
      id: 'rem-task-1',
      targetType: 'TASK',
      taskId: 'task-active',
      channel: 'NOTIFICATION',
      offsetMin: 60, // 60 menit sebelum due
      isEnabled: true,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'rem-task-done',
      targetType: 'TASK',
      taskId: 'task-done',
      channel: 'NOTIFICATION',
      offsetMin: 60,
      isEnabled: true,
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: 'rem-task-past',
      targetType: 'TASK',
      taskId: 'task-past',
      channel: 'NOTIFICATION',
      offsetMin: 0,
      isEnabled: true,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  const drafts = planAlarms({
    reminders,
    events: [],
    exceptions: [],
    tasks,
    now,
    todayStr: '2026-11-16',
  });

  assert.equal(drafts.length, 1);
  assert.equal(drafts[0]?.reminderId, 'rem-task-1');
  assert.equal(drafts[0]?.fireAt, now + 4 * oneHour); // 5 jam - 1 jam = 4 jam lagi
  assert.equal(drafts[0]?.title, 'Laporan Modul 4');
  assert.equal(drafts[0]?.deepLink, `${BRAND.urlScheme}://task/task-active`);
});

test('planAlarms: schedules weekly event reminders and respects CANCELLED exceptions', () => {
  // Misalkan today adalah 2026-11-16 (Senin) jam 06:00 waktu LOKAL perangkat.
  // startMin adalah jam-dinding lokal, jadi fireAt dihitung dari midnight lokal.
  const todayStr = '2026-11-16';
  const todayLocalMidnight = new Date(2026, 10, 16).getTime();
  const now = todayLocalMidnight + 6 * 3_600_000; // jam 06:00 lokal

  const lecture: Event = {
    id: 'evt-algo',
    semesterId: 'sem-1',
    kind: 'LECTURE',
    title: 'Struktur Data & Algoritma',
    repeat: 'WEEKLY',
    weekday: 1, // Setiap Senin
    intervalWeeks: 1,
    validFrom: '2026-11-02',
    validUntil: '2026-11-30',
    startMin: 450, // 07:30
    endMin: 550,   // 09:10
    room: 'C 2.04',
    createdAt: 0,
    updatedAt: 0,
  };

  const exceptions: EventException[] = [
    // Senin depan (2026-11-23) kelas dibatalkan
    {
      id: 'exc-cancel',
      eventId: 'evt-algo',
      date: '2026-11-23',
      type: 'CANCELLED',
      createdAt: 0,
    },
  ];

  const reminders: Reminder[] = [
    {
      id: 'rem-lecture',
      targetType: 'EVENT',
      eventId: 'evt-algo',
      channel: 'ALARM',
      offsetMin: 30, // 30 menit sebelum kelas (07:00)
      isEnabled: true,
      createdAt: 0,
      updatedAt: 0,
    },
  ];

  // Jendela 14 hari: 16 Nov s/d 30 Nov
  // Senin 16 Nov: masuk (jam 07:00 > now jam 06:00)
  // Senin 23 Nov: dibatalkan (dilewati)
  // Senin 30 Nov: masuk (jam 07:00)
  const drafts = planAlarms({
    reminders,
    events: [lecture],
    exceptions,
    tasks: [],
    now,
    todayStr,
    horizonDays: 14,
  });

  assert.equal(drafts.length, 2);
  assert.equal(drafts[0]?.occurrenceKey, '2026-11-16');
  assert.equal(drafts[0]?.channel, 'ALARM');
  // 07:30 (450 min) - 30 min = 07:00 lokal (420 min = 25_200_000 ms)
  assert.equal(drafts[0]?.fireAt, todayLocalMidnight + 420 * 60_000);

  // Kemunculan kedua: 30 Nov
  assert.equal(drafts[1]?.occurrenceKey, '2026-11-30');
});

test('planAlarms: respects capacity limit (CAP)', () => {
  const now = 1_000_000;
  const tasks: Task[] = Array.from({ length: 100 }, (_, i) => ({
    id: `t-${i}`,
    semesterId: 'sem-1',
    title: `Tugas ${i}`,
    type: 'ASSIGNMENT',
    dueAt: now + (i + 1) * 3_600_000,
    dueHasTime: true,
    priority: 1,
    status: 'TODO',
    createdAt: 0,
    updatedAt: 0,
  }));

  const reminders: Reminder[] = tasks.map((t) => ({
    id: `rem-${t.id}`,
    targetType: 'TASK',
    taskId: t.id,
    channel: 'NOTIFICATION',
    offsetMin: 0,
    isEnabled: true,
    createdAt: 0,
    updatedAt: 0,
  }));

  const capLimit = 15;
  const drafts = planAlarms({
    reminders,
    events: [],
    exceptions: [],
    tasks,
    now,
    todayStr: '2026-11-16',
    cap: capLimit,
  });

  assert.equal(drafts.length, capLimit);
  // Harus terurut dari yang paling dekat
  assert.ok((drafts[0]?.fireAt ?? 0) < (drafts[1]?.fireAt ?? 0));
});

test('planAlarms: task occurrenceKey changes when dueAt changes (reschedule after fired)', () => {
  const now = 1_700_000_000_000;
  const base = { semesterId: 'sem-1', title: 'T', type: 'ASSIGNMENT' as const, dueHasTime: true, priority: 1 as const, status: 'TODO' as const, createdAt: 0, updatedAt: 0 };
  const reminders: Reminder[] = [
    { id: 'rem-t', targetType: 'TASK', taskId: 't', channel: 'NOTIFICATION', offsetMin: 0, isEnabled: true, createdAt: 0, updatedAt: 0 },
  ];
  const plan = (dueAt: number) =>
    planAlarms({ reminders, events: [], exceptions: [], tasks: [{ id: 't', dueAt, ...base }], now, todayStr: '2026-11-16' });

  const before = plan(now + 3_600_000)[0]?.occurrenceKey;
  const after = plan(now + 7 * 86_400_000)[0]?.occurrenceKey;
  assert.ok(before && after);
  assert.notEqual(before, after);
});

test('planAlarms: MOVED occurrence on a regular date of the same event gets a distinct occurrenceKey', () => {
  const todayStr = '2026-11-16';
  const now = new Date(2026, 10, 16).getTime(); // 00:00 lokal
  const lecture: Event = {
    id: 'evt', semesterId: 'sem-1', kind: 'LECTURE', title: 'Kuliah', repeat: 'WEEKLY', weekday: 1, intervalWeeks: 1,
    validFrom: '2026-11-02', startMin: 480, endMin: 580, createdAt: 0, updatedAt: 0,
  };
  // Pertemuan 16 Nov dipindah ke Senin 23 Nov jam 13:00 (23 Nov tetap ada kelas rutin 08:00)
  const exceptions: EventException[] = [
    { id: 'x', eventId: 'evt', date: '2026-11-16', type: 'MOVED', newDate: '2026-11-23', newStartMin: 780, newEndMin: 880, createdAt: 0 },
  ];
  const reminders: Reminder[] = [
    { id: 'rem-e', targetType: 'EVENT', eventId: 'evt', channel: 'ALARM', offsetMin: 0, isEnabled: true, createdAt: 0, updatedAt: 0 },
  ];

  const drafts = planAlarms({ reminders, events: [lecture], exceptions, tasks: [], now, todayStr, horizonDays: 7 });
  const on23 = drafts.filter((d) => d.fireAt >= new Date(2026, 10, 23).getTime());
  assert.equal(on23.length, 2);
  assert.equal(new Set(on23.map((d) => d.occurrenceKey)).size, 2);
});
