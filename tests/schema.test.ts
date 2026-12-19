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
  alarmQueue,
} from '../src/data/db/schema.ts';
import { isPersonalFormDirty } from '../src/domain/validation.ts';

test('sqlite pragmas: contains required performance and integrity settings', () => {
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA journal_mode = WAL;'));
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA foreign_keys = ON;'));
  assert.ok(SQLITE_PRAGMAS.includes('PRAGMA synchronous = NORMAL;'));
});

test('schema tables: verifies all 7 tables exist and are properly named', () => {
  assert.ok(semesters, 'semesters table must be defined');
  assert.ok(courses, 'courses table must be defined');
  assert.ok(events, 'events table must be defined');
  assert.ok(eventExceptions, 'event_exceptions table must be defined');
  assert.ok(tasks, 'tasks table must be defined');
  assert.ok(reminders, 'reminders table must be defined');
  assert.ok(alarmQueue, 'alarm_queue table must be defined');
  assert.equal(SCHEMA_VERSION, 5, 'SCHEMA_VERSION must be 5 after semester period cleanup migration');
  assert.ok(events.category, 'events table must have category column');
  assert.ok(tasks.seriesId, 'tasks table must have seriesId column');
});

test('isPersonalFormDirty: correctly flags dirty input states', () => {
  assert.equal(isPersonalFormDirty({ title: '' }), false);
  assert.equal(isPersonalFormDirty({ title: 'Rapat BEM' }), true);
  assert.equal(isPersonalFormDirty({ title: '', room: 'Gedung C' }), true);
  assert.equal(isPersonalFormDirty({ title: '', notes: 'Catatan' }), true);
});
