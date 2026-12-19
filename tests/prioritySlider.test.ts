import test from 'node:test';
import assert from 'node:assert/strict';
import { pointerToPosition, positionToPriority } from '../src/domain/prioritySlider.ts';

test('pointerToPosition: ujung kiri, tengah, ujung kanan, dan di luar trek', () => {
  const width = 300;
  const thumb = 28;
  assert.equal(pointerToPosition(0, width, thumb), 0);
  assert.equal(pointerToPosition(-50, width, thumb), 0);
  assert.equal(pointerToPosition(width / 2, width, thumb), 1);
  assert.equal(pointerToPosition(width, width, thumb), 2);
  assert.equal(pointerToPosition(width + 80, width, thumb), 2);
});

test('pointerToPosition: lebar trek belum terukur tidak menghasilkan NaN', () => {
  assert.equal(pointerToPosition(10, 0, 28), 0);
  assert.equal(pointerToPosition(10, 20, 28), 0);
});

test('positionToPriority: snap ke posisi terdekat', () => {
  assert.equal(positionToPriority(0), 0);
  assert.equal(positionToPriority(0.49), 0);
  assert.equal(positionToPriority(0.51), 1);
  assert.equal(positionToPriority(1.49), 1);
  assert.equal(positionToPriority(1.51), 2);
  assert.equal(positionToPriority(5), 2);
  assert.equal(positionToPriority(-3), 0);
});
