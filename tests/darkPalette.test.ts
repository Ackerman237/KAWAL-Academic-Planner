import test from 'node:test';
import assert from 'node:assert/strict';
import { LIGHT_COLORS, DARK_COLORS, OVERLAY } from '../src/theme/tokens.ts';
import { schemeFor } from '../src/theme/scheme.ts';

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

test('dark palette: has exactly the same tokens as the light palette', () => {
  assert.deepEqual(Object.keys(DARK_COLORS).sort(), Object.keys(LIGHT_COLORS).sort());
  assert.deepEqual(
    Object.keys(DARK_COLORS.course).sort(),
    Object.keys(LIGHT_COLORS.course).sort()
  );
});

test('dark palette: ink stays readable on every accent and surface', () => {
  const backgrounds = [
    DARK_COLORS.paper,
    DARK_COLORS.surface,
    DARK_COLORS.surfacePure,
    DARK_COLORS.primary,
    DARK_COLORS.coral,
    DARK_COLORS.mint,
    DARK_COLORS.periwinkle,
    ...Object.values(DARK_COLORS.course),
    DARK_COLORS.tintYellow,
    DARK_COLORS.tintCoralSoft,
    DARK_COLORS.tintPeriwinkle,
  ];
  for (const bg of backgrounds) {
    assert.ok(contrast(DARK_COLORS.ink, bg) >= 4.5, `ink on ${bg} below 4.5:1`);
  }
});

test('dark palette: no surface or accent is glaring bright', () => {
  const all = [
    DARK_COLORS.paper,
    DARK_COLORS.surface,
    DARK_COLORS.surfacePure,
    DARK_COLORS.surfaceAlt,
    DARK_COLORS.primary,
    DARK_COLORS.coral,
    DARK_COLORS.mint,
    DARK_COLORS.periwinkle,
    ...Object.values(DARK_COLORS.course),
  ];
  for (const color of all) {
    assert.ok(luminance(color) < 0.2, `${color} too bright for dark mode`);
  }
});

test('scheme: schemeFor maps stored preference to a color scheme', () => {
  assert.equal(schemeFor('DARK'), 'dark');
  assert.equal(schemeFor('LIGHT'), 'light');
  assert.equal(schemeFor(undefined), 'light');
  // SYSTEM tanpa modul native (test runner) jatuh ke terang
  assert.equal(schemeFor('SYSTEM'), 'light');
});

test('overlay: tint follows ink and ink scrim stays dark in light mode', () => {
  assert.equal(OVERLAY.tint(0.5), 'rgba(23, 23, 23, 0.5)');
  assert.equal(OVERLAY.ink(0.5), 'rgba(23, 23, 23, 0.5)');
});
