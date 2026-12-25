import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sliderFraction, sliderValueAt, volumePercent } from '../src/domain/volume.ts';

test('volume: titik di penggeser jadi tingkat terdekat dan tidak keluar batas', () => {
  assert.equal(sliderValueAt(0, 300, 1, 15), 1);
  assert.equal(sliderValueAt(300, 300, 1, 15), 15);
  assert.equal(sliderValueAt(150, 300, 1, 15), 8);
  assert.equal(sliderValueAt(-40, 300, 0, 15), 0);
  assert.equal(sliderValueAt(900, 300, 0, 15), 15);
  assert.equal(sliderValueAt(10, 0, 1, 15), 1);
});

test('volume: isi penggeser dan persen', () => {
  assert.equal(sliderFraction({ value: 1, min: 1, max: 15 }), 0);
  assert.equal(sliderFraction({ value: 15, min: 1, max: 15 }), 1);
  assert.equal(sliderFraction({ value: 3, min: 3, max: 3 }), 0);
  assert.equal(volumePercent({ value: 15, min: 1, max: 15 }), 100);
  assert.equal(volumePercent({ value: 0, min: 0, max: 15 }), 0);
});
