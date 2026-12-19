import test from 'node:test';
import assert from 'node:assert/strict';
import { effectivePriority } from '../src/domain/urgency.ts';

const HOUR = 3_600_000;
const NOW = 1_800_000_000_000;

test('effectivePriority: escalates gradually as deadline approaches without lowering initial priority', () => {
  // > 72 jam: ikuti prioritas awal
  assert.equal(effectivePriority({ dueAt: NOW + 96 * HOUR, priority: 0 }, NOW), 0);
  assert.equal(effectivePriority({ dueAt: NOW + 96 * HOUR, priority: 1 }, NOW), 1);
  assert.equal(effectivePriority({ dueAt: NOW + 96 * HOUR, priority: 2 }, NOW), 2);

  // 24 < sisa <= 72 jam: minimal Sedang (1)
  assert.equal(effectivePriority({ dueAt: NOW + 48 * HOUR, priority: 0 }, NOW), 1);
  assert.equal(effectivePriority({ dueAt: NOW + 48 * HOUR, priority: 1 }, NOW), 1);
  assert.equal(effectivePriority({ dueAt: NOW + 48 * HOUR, priority: 2 }, NOW), 2);

  // <= 24 jam atau terlambat: otomatis Tinggi (2)
  assert.equal(effectivePriority({ dueAt: NOW + 24 * HOUR, priority: 0 }, NOW), 2);
  assert.equal(effectivePriority({ dueAt: NOW + 0.5 * HOUR, priority: 1 }, NOW), 2);
  assert.equal(effectivePriority({ dueAt: NOW - 2 * HOUR, priority: 0 }, NOW), 2);

  // Tugas selesai (DONE): tetap prioritas awal
  assert.equal(effectivePriority({ dueAt: NOW - 2 * HOUR, priority: 0, status: 'DONE' }, NOW), 0);
});
