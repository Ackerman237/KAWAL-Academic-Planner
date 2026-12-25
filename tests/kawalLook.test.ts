import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_KAWAL_LOOK, KAWAL_FONT_IDS, KAWAL_PALETTE_IDS, parseLook } from '../src/theme/look.ts';
import { edgeShadowStrokes, pillGap } from '../src/domain/navShape.ts';
import { blendHex } from '../src/theme/scheme.ts';
import { KAWAL_FONTS, KAWAL_FONT_SETS, KAWAL_PALETTES, KAWAL_TEXT, buildKawalTheme, buildTheme, kawalTextFor } from '../src/theme/tokens.ts';

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('pilihan tampilan yang rusak atau tidak dikenal kembali ke bawaan', () => {
  assert.deepEqual(parseLook(undefined), DEFAULT_KAWAL_LOOK);
  assert.deepEqual(parseLook('{rusak'), DEFAULT_KAWAL_LOOK);
  assert.deepEqual(parseLook('null'), DEFAULT_KAWAL_LOOK);
  assert.deepEqual(parseLook('{"palette":"LAUT","font":"X","addSide":"LEFT"}'), {
    ...DEFAULT_KAWAL_LOOK,
    palette: 'LAUT',
    addSide: 'LEFT',
  });
});

test('teks dan warna status terbaca (4,5) di semua palet, terang dan gelap', () => {
  for (const id of KAWAL_PALETTE_IDS) {
    for (const scheme of ['light', 'dark'] as const) {
      const c = KAWAL_PALETTES[id][scheme];
      const check = (fg: keyof typeof c, bg: keyof typeof c) =>
        assert.ok(contrast(c[fg], c[bg]) >= 4.5, `${id} ${scheme} ${fg}/${bg} ${contrast(c[fg], c[bg]).toFixed(2)}`);
      for (const bg of ['bg', 'surface', 'surfaceSunken', 'noteBg'] as const) {
        for (const fg of ['textMuted', 'danger', 'warning', 'success'] as const) check(fg, bg);
      }
      check('textMuted', 'primarySoft');
      check('primary', 'primarySoft');
      check('danger', 'dangerSoft');
      check('warning', 'warningSoft');
      check('success', 'successSoft');
      for (const bg of ['primary', 'danger', 'success'] as const) check('onPrimary', bg);
      assert.ok(contrast(c.text, c.bg) >= 7, `${id} ${scheme} text`);
    }
  }
});

test('ganti font hanya mengganti keluarga huruf, kecuali Mono dan Mudah dibaca', () => {
  assert.equal(kawalTextFor('DEFAULT'), KAWAL_TEXT);
  const lora = kawalTextFor('LORA');
  assert.equal(lora.screenTitle.fontFamily, 'Lora-SemiBold');
  assert.equal(lora.input.fontFamily, 'Lora-Medium');
  // Selain Bawaan, hanya teks kecil Lora yang boleh tetap memakai font bawaan.
  assert.equal(lora.label.fontFamily, KAWAL_FONTS.bodyMedium);
  assert.equal(lora.bodySmall.fontFamily, 'Lora-Medium');
  const bawaan = new Set<string>(Object.values(KAWAL_FONTS));
  for (const id of KAWAL_FONT_IDS.filter((font) => font !== 'DEFAULT')) {
    for (const style of Object.values(kawalTextFor(id))) {
      assert.equal(bawaan.has(style.fontFamily), id === 'LORA' && style.fontSize <= 12, `${id} ${style.fontSize}`);
    }
  }
  assert.equal(lora.screenTitle.fontSize, KAWAL_TEXT.screenTitle.fontSize);
  const mono = kawalTextFor('MONO');
  assert.equal(mono.screenTitle.fontSize, 24);
  assert.equal(mono.input.fontSize, 14);
  assert.equal(mono.label.fontSize, 12);
  const readable = kawalTextFor('READABLE');
  assert.equal(readable.label.fontSize, 13);
  assert.equal(readable.badge.fontSize, 11);
  for (const id of KAWAL_FONT_IDS) {
    const families = new Set<string>(Object.values(KAWAL_FONT_SETS[id]));
    if (id === 'LORA') Object.values(KAWAL_FONTS).forEach((family) => families.add(family));
    for (const style of Object.values(kawalTextFor(id))) assert.ok(families.has(style.fontFamily));
  }
});

test('bayangan bilah makin pudar menjauhi tepi dan tidak melebihi kepekatannya', () => {
  const layers = edgeShadowStrokes({ opacity: 0.1, blur: 16, lift: 4 });
  assert.ok(layers.every((layer) => layer.opacity >= 0));
  assert.ok(layers.reduce((sum, layer) => sum + layer.opacity, 0) <= 0.1);
  assert.equal(layers.at(-1)?.width, 40);
});

test('jarak pil ke tombol tambah sama dengan tepi layar, mengecil hanya di HP sempit', () => {
  const gap = (width: number) => pillGap(width, 20, 7, 360);
  assert.deepEqual([320, 350, 360, 411, 800].map(gap), [7, 10, 20, 20, 20]);
});

test('warna bilah jam di balik tirai', () => {
  assert.equal(blendHex('#000000', '#FFFFFF', 0.8), '#CCCCCC');
  assert.equal(blendHex('#8E4A57', '#141C18', 1), '#141C18');
});

test('tema memakai palet dan font terpilih', () => {
  const look = { ...DEFAULT_KAWAL_LOOK, palette: 'UNGU', font: 'NUNITO' } as const;
  const { kawal } = buildTheme('dark', look);
  assert.equal(kawal.colors, KAWAL_PALETTES.UNGU.dark);
  assert.equal(kawal.fonts.title, 'Nunito-Bold');
  assert.equal(kawal.look, look);
});

/** Jarak OKLab: beda yang terasa di mata, 0 berarti sama. */
function colorGap(a: string, b: string): number {
  const lab = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * bl);
    const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * bl);
    const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * bl);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  };
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(...x.map((v, i) => v - y[i]!));
}

test('warna sorot jelas beda dari tulisan putih dan terbaca di atas warna utama', () => {
  const lum = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  for (const id of KAWAL_PALETTE_IDS) {
    const { hero, alarm } = buildKawalTheme(false, { ...DEFAULT_KAWAL_LOOK, palette: id });
    const gap = colorGap(hero.accent, alarm.screen.text);
    assert.ok(gap >= 0.12, `${id} beda dari putih ${gap.toFixed(3)}`);
    const contrast = (lum(hero.accent) + 0.05) / (lum(hero.bg) + 0.05);
    assert.ok(contrast >= 4.5, `${id} ${contrast.toFixed(2)}`);
  }
});