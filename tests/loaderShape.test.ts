import test from 'node:test';
import assert from 'node:assert/strict';
import { LOADER_ARC, LOADER_K, loaderPath } from '../src/domain/loaderShape.ts';

test('loading KAWAL: kedua bentuk sama banyak titiknya dan berada di bidang 100×100', () => {
  assert.equal(LOADER_K.length, LOADER_ARC.length);
  for (const v of [...LOADER_K, ...LOADER_ARC]) assert.ok(v >= 0 && v <= 100, String(v));
});

test('loading KAWAL: satu siklus berawal dan berakhir sebagai huruf K', () => {
  const at = (t: number) => loaderPath(t, LOADER_K, LOADER_ARC);
  assert.equal(at(0), at(0.999));
  assert.notEqual(at(0), at(0.5));
  assert.ok(!at(0.5).includes('NaN'));
});
