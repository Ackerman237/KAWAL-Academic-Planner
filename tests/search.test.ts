import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAcademicEntities } from '../src/data/repositories/searchRepo.ts';

test('searchAcademicEntities: returns empty array for blank or whitespace query', () => {
  assert.deepEqual(searchAcademicEntities(''), []);
  assert.deepEqual(searchAcademicEntities('   '), []);
});

test('searchAcademicEntities: finds courses by name or code', () => {
  const results = searchAcademicEntities('Struktur');
  assert.ok(results.length > 0);
  const found = results.find((r) => r.type === 'course' && r.title.includes('Struktur Data'));
  assert.ok(found);
  assert.equal(found?.type, 'course');
});

test('searchAcademicEntities: finds tasks by title or notes', () => {
  const results = searchAcademicEntities('Laporan');
  assert.ok(results.length > 0);
  const foundTask = results.find((r) => r.type === 'task');
  assert.ok(foundTask);
});

test('searchAcademicEntities: finds events by title or room', () => {
  const results = searchAcademicEntities('Lab');
  assert.ok(results.length > 0);
  const found = results.find((r) => r.subtitle?.includes('Lab') || r.title.includes('Lab'));
  assert.ok(found);
  assert.equal(found?.type, 'event');
  assert.ok(found?.eventKind);
});

test('searchAcademicEntities: respects limit parameter', () => {
  const results = searchAcademicEntities('a', 'sem-5', 2);
  assert.ok(results.length <= 2);
});
