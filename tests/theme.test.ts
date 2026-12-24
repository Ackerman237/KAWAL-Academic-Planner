import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getThemePreference, setThemePreference } from '../src/data/repositories/themeRepo.ts';
import { schemeFor } from '../src/theme/scheme.ts';

test('schemeFor: pilihan pengguna menang, SYSTEM ikut perangkat, bawaan terang', () => {
  assert.equal(schemeFor('DARK', 'light'), 'dark');
  assert.equal(schemeFor('LIGHT', 'dark'), 'light');
  assert.equal(schemeFor('SYSTEM', 'dark'), 'dark');
  assert.equal(schemeFor('SYSTEM', 'light'), 'light');
  assert.equal(schemeFor(undefined), 'light');
});

test('themeRepo: stores and retrieves theme preference correctly', () => {
  setThemePreference('DARK');
  assert.equal(getThemePreference(), 'DARK');

  setThemePreference('LIGHT');
  assert.equal(getThemePreference(), 'LIGHT');
});
