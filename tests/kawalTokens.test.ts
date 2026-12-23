import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KAWAL_DARK, KAWAL_LIGHT, buildTheme } from '../src/theme/tokens.ts';

test('theme.kawal mengikuti skema terang dan gelap', () => {
  assert.equal(buildTheme('light').kawal.colors, KAWAL_LIGHT);
  assert.equal(buildTheme('dark').kawal.colors, KAWAL_DARK);
});

test('aksen kustom lama tidak mengubah palet redesain', () => {
  assert.equal(buildTheme('light', 'GEIST', 'IVORY', '#38BDF8').kawal.colors.primary, KAWAL_LIGHT.primary);
});
