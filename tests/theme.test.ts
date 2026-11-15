import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveActiveTheme } from '../src/domain/theme.ts';
import { getThemePreference, setThemePreference } from '../src/data/repositories/themeRepo.ts';
import { COLORS } from '../src/theme/tokens.ts';

test('theme: resolveActiveTheme respects explicit LIGHT preference', () => {
  const theme = resolveActiveTheme('LIGHT', 'dark');
  assert.equal(theme.isDark, false);
  assert.equal(theme.paper, COLORS.paper);
  assert.equal(theme.ink, COLORS.ink);
});

test('theme: resolveActiveTheme resolves dark tokens on DARK preference', () => {
  const theme = resolveActiveTheme('DARK', 'light');
  assert.equal(theme.isDark, true);
  assert.equal(theme.paper, COLORS.dark.background);
  assert.equal(theme.surface, COLORS.dark.surface);
  assert.equal(theme.ink, COLORS.dark.ink);
  assert.equal(theme.border, COLORS.dark.border);
});

test('theme: resolveActiveTheme adapts to systemColorScheme on SYSTEM preference', () => {
  const darkSystem = resolveActiveTheme('SYSTEM', 'dark');
  assert.equal(darkSystem.isDark, true);

  const lightSystem = resolveActiveTheme('SYSTEM', 'light');
  assert.equal(lightSystem.isDark, false);
});

test('themeRepo: stores and retrieves theme preference correctly', () => {
  setThemePreference('DARK');
  assert.equal(getThemePreference(), 'DARK');

  setThemePreference('LIGHT');
  assert.equal(getThemePreference(), 'LIGHT');
});
