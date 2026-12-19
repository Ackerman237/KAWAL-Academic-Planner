import test from 'node:test';
import assert from 'node:assert/strict';
import { isMinimalVariant } from '../src/theme/scheme.ts';

test('default neo-brutalism (IVORY terang, GEIST gelap) bukan minimalis', () => {
  assert.equal(isMinimalVariant('light', 'IVORY', 'GEIST'), false);
  assert.equal(isMinimalVariant('dark', 'IVORY', 'GEIST'), false);
});

test('varian terang selain IVORY minimalis', () => {
  for (const v of ['SNOW', 'SAGE', 'MONO_LIGHT'] as const) {
    assert.equal(isMinimalVariant('light', v, 'GEIST'), true);
  }
});

test('varian gelap selain GEIST minimalis', () => {
  for (const v of ['OLED', 'ZINC', 'MONO'] as const) {
    assert.equal(isMinimalVariant('dark', 'IVORY', v), true);
  }
});

test('skema aktif menentukan varian yang dinilai', () => {
  assert.equal(isMinimalVariant('light', 'IVORY', 'MONO'), false);
  assert.equal(isMinimalVariant('dark', 'SAGE', 'GEIST'), false);
});
