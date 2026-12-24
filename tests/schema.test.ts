import test from 'node:test';
import assert from 'node:assert/strict';
import { SQLITE_PRAGMAS } from '../src/data/db/pragmas.ts';
import { SCHEMA_VERSION } from '../src/data/db/client.ts';
import {
  semesters,
  courses,
  events,
  eventExceptions,
  tasks,
  reminders,
  meetings,
  meetingLinks,
  meetingFiles,
  alarmQueue,
} from '../src/data/db/schema.ts';

test('sqlite pragmas: contains required performance and integrity settings', () => {
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA journal_mode = WAL;'));
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA foreign_keys = ON;'));
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA synchronous = NORMAL;'));
});

test('schema tables: verifies all 10 tables exist and are properly named', () => {
  assert.ok(semesters, 'semesters table must be defined');
  assert.ok(courses, 'courses table must be defined');
  assert.ok(events, 'events table must be defined');
  assert.ok(eventExceptions, 'event_exceptions table must be defined');
  assert.ok(tasks, 'tasks table must be defined');
  assert.ok(reminders, 'reminders table must be defined');
  assert.ok(alarmQueue, 'alarm_queue table must be defined');
  assert.ok(meetings, 'meetings table must be defined');
  assert.ok(meetingLinks, 'meeting_links table must be defined');
  assert.ok(meetingFiles, 'meeting_files table must be defined');
  assert.ok(tasks.meetingId, 'tasks table must have meetingId column');
  assert.equal(SCHEMA_VERSION, 7, 'SCHEMA_VERSION must be 7 after class link migration');
  assert.ok(events.category, 'events table must have category column');
  assert.ok(tasks.seriesId, 'tasks table must have seriesId column');
});
