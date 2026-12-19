import test from 'node:test';
import assert from 'node:assert/strict';
import { LIGHT_COLORS, LIGHT_VARIANTS, DARK_COLORS, DARK_VARIANTS, OVERLAY, buildTheme } from '../src/theme/tokens.ts';
import { DARK_VARIANT_IDS, LIGHT_VARIANT_IDS, schemeFor, normalizeDarkVariant, normalizeLightVariant } from '../src/theme/scheme.ts';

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

function isPureGray(hex: string): boolean {
  const r = hex.slice(1, 3).toLowerCase();
  const g = hex.slice(3, 5).toLowerCase();
  const b = hex.slice(5, 7).toLowerCase();
  return r === g && g === b;
}

test('dark variants: every variant has the same tokens as the light palette', () => {
  for (const id of DARK_VARIANT_IDS) {
    const palette = DARK_VARIANTS[id];
    assert.deepEqual(Object.keys(palette).sort(), Object.keys(LIGHT_COLORS).sort(), `${id} keys mismatch`);
    assert.deepEqual(
      Object.keys(palette.course).sort(),
      Object.keys(LIGHT_COLORS.course).sort(),
      `${id} course keys mismatch`
    );
  }
});

test('dark variants: contrast meets WCAG AA across surfaces, chips, and actions', () => {
  for (const id of DARK_VARIANT_IDS) {
    const p = DARK_VARIANTS[id];
    const inkBackgrounds = [
      p.paper,
      p.surface,
      p.surfacePure,
      p.periwinkle,
      ...Object.values(p.course),
      p.tintYellow,
      p.tintCoralSoft,
      p.tintPeriwinkle,
    ];
    for (const bg of inkBackgrounds) {
      assert.ok(contrast(p.ink, bg) >= 4.5, `${id}: ink ${p.ink} on ${bg} below 4.5:1`);
    }
    assert.ok(contrast(p.onPrimary, p.primary) >= 4.5, `${id}: onPrimary on primary below 4.5:1`);
    assert.ok(contrast(p.onCoral, p.coral) >= 4.5, `${id}: onCoral on coral below 4.5:1`);
    assert.ok(contrast(p.onMint, p.mint) >= 4.5, `${id}: onMint on mint below 4.5:1`);
  }
});

test('dark variants: surfaces stay dark and GEIST/OLED/MONO neutrals have zero brown tint', () => {
  for (const id of DARK_VARIANT_IDS) {
    const p = DARK_VARIANTS[id];
    for (const color of [p.paper, p.surface, p.surfacePure, p.surfaceAlt, ...Object.values(p.course)]) {
      assert.ok(luminance(color) < 0.12, `${id}: ${color} too bright for dark surface`);
    }
  }
  for (const id of ['GEIST', 'OLED', 'MONO'] as const) {
    const p = DARK_VARIANTS[id];
    const neutrals =
      id === 'MONO'
        ? [p.paper, p.surface, p.surfacePure, p.ink, p.line, p.shadow, p.primary]
        : [p.paper, p.surface, p.surfacePure, p.ink, p.line, p.shadow];
    for (const color of neutrals) {
      assert.ok(isPureGray(color), `${id}: ${color} is not pure grayscale (R=G=B)`);
    }
  }
});

test('scheme: schemeFor and normalizeDarkVariant handle valid and fallback values', () => {
  assert.equal(schemeFor('DARK'), 'dark');
  assert.equal(schemeFor('LIGHT'), 'light');
  assert.equal(schemeFor(undefined), 'light');
  assert.equal(schemeFor('SYSTEM'), 'light');
  assert.equal(schemeFor('SYSTEM', 'dark'), 'dark');
  assert.equal(schemeFor('SYSTEM', 'light'), 'light');
  assert.equal(normalizeDarkVariant('OLED'), 'OLED');
  assert.equal(normalizeDarkVariant('UNKNOWN'), 'GEIST');
  assert.equal(normalizeLightVariant('SAGE'), 'SAGE');
  assert.equal(normalizeLightVariant('UNKNOWN'), 'IVORY');
});

test('light variants: every variant has the same tokens and readable ink/primary contrast', () => {
  for (const id of LIGHT_VARIANT_IDS) {
    const p = LIGHT_VARIANTS[id];
    assert.deepEqual(Object.keys(p).sort(), Object.keys(LIGHT_COLORS).sort(), `${id} keys mismatch`);
    assert.ok(contrast(p.ink, p.paper) >= 4.5, `${id}: ink on paper below 4.5:1`);
    assert.ok(contrast(p.ink, p.surface) >= 4.5, `${id}: ink on surface below 4.5:1`);
    assert.ok(contrast(p.onPrimary, p.primary) >= 4.5, `${id}: onPrimary on primary below 4.5:1`);
  }
});

test('overlay: tint follows ink and ink scrim stays dark in light mode', () => {
  assert.equal(OVERLAY.tint(0.5), 'rgba(23, 23, 23, 0.5)');
  assert.equal(OVERLAY.ink(0.5), 'rgba(23, 23, 23, 0.5)');
});

test('buildTheme: builds isolated light and dark variant theme objects', () => {
  const light = buildTheme('light', 'GEIST', 'SNOW');
  const oled = buildTheme('dark', 'OLED');
  const mono = buildTheme('dark', 'MONO');

  assert.equal(light.isDark, false);
  assert.equal(light.colors.paper, LIGHT_VARIANTS.SNOW.paper);
  assert.equal(light.colors.onPrimary, LIGHT_COLORS.onPrimary);

  assert.equal(oled.isDark, true);
  assert.equal(oled.colors.paper, DARK_VARIANTS.OLED.paper);
  assert.notEqual(oled.colors.paper, '#000000');
  assert.equal(oled.shapes.border.color, DARK_VARIANTS.OLED.line);
  assert.equal(oled.shadows.card.color, DARK_VARIANTS.OLED.shadow);
  assert.equal(oled.overlay.tint(0.5), 'rgba(237, 237, 237, 0.5)');
  assert.equal(oled.overlay.ink(0.5), 'rgba(0, 0, 0, 0.5)');

  assert.equal(mono.colors.coral, '#D4D4D4');
  assert.equal(DARK_COLORS.paper, DARK_VARIANTS.GEIST.paper);
});
