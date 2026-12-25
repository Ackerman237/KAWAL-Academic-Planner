import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREATE_TABLES_SQL } from '../../src/data/db/init.ts';
import { getCoursesFromDb } from '../../src/data/repositories/coursesRepo.ts';
import { getTasksFromDb, insertTaskToDb, toggleTaskDoneInDb } from '../../src/data/repositories/tasksRepo.ts';
import { getEventsFromDb, getExceptionsFromDb } from '../../src/data/repositories/calendarRepo.ts';

test('init: CREATE_TABLES_SQL defines all 10 required tables', () => {
  const requiredTables = [
    'semesters',
    'courses',
    'events',
    'event_exceptions',
    'tasks',
    'reminders',
    'meetings',
    'meeting_links',
    'meeting_files',
    'alarm_queue',
  ];

  for (const table of requiredTables) {
    const tablePattern = new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`, 'i');
    assert.match(
      CREATE_TABLES_SQL,
      tablePattern,
      `Tabel ${table} harus terdefinisi di CREATE_TABLES_SQL`
    );
  }
});

test('init: CREATE_TABLES_SQL defines essential performance indices', () => {
  const requiredIndices = [
    'ux_semesters_one_active',
    'ix_courses_sem',
    'ix_events_weekly',
    'ix_events_oneoff',
    'ux_event_exceptions_event_date',
    'ix_tasks_open',
    'ix_tasks_done',
    'ux_alarmq_reminder_occ',
  ];

  for (const idx of requiredIndices) {
    assert.ok(
      CREATE_TABLES_SQL.includes(idx),
      `Indeks ${idx} harus terdefinisi di CREATE_TABLES_SQL`
    );
  }
});

test('repositories: fallback safely to mock data in test runner', () => {
  const courses = getCoursesFromDb();
  assert.ok(courses.length > 0);
  assert.equal(courses[0]?.semesterId, 'sem-5');

  const tasks = getTasksFromDb();
  assert.ok(tasks.length > 0);

  const events = getEventsFromDb();
  assert.ok(events.length > 0);

  const exceptions = getExceptionsFromDb();
  assert.ok(Array.isArray(exceptions));
});

test('tasksRepo: insertTaskToDb and toggleTaskDoneInDb execute safely without uncaught errors', () => {
  assert.doesNotThrow(() => {
    insertTaskToDb({
      id: 'task-test-1',
      semesterId: 'sem-5',
      title: 'Tugas Uji Coba',
      dueAt: Date.now() + 100000,
      priority: 1,
      status: 'TODO',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  });

  assert.doesNotThrow(() => {
    toggleTaskDoneInDb('task-test-1', true);
  });
});
