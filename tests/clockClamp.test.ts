import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampHour, clampMinute } from '../src/domain/time.ts';

test('clampMinute membatasi menit ke 0-59 (input "80" menjadi 59)', () => {
  assert.equal(clampMinute(80), 59);
  assert.equal(clampMinute(60), 59);
  assert.equal(clampMinute(59), 59);
  assert.equal(clampMinute(0), 0);
  assert.equal(clampMinute(-5), 0);
  assert.equal(clampMinute(NaN), 0);
});

test('clampHour membatasi jam ke 0-23', () => {
  assert.equal(clampHour(80), 23);
  assert.equal(clampHour(24), 23);
  assert.equal(clampHour(23), 23);
  assert.equal(clampHour(-1), 0);
  assert.equal(clampHour(Number.NaN), 0);
});
