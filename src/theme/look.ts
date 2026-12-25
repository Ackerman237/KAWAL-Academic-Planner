// Pilihan tampilan redesain: palet, font, dan gaya navigasi.

export const KAWAL_PALETTE_IDS = [
  'HUTAN', 'LAUT', 'ZAITUN', 'MAWAR',
  'BIRU', 'UNGU', 'JINGGA', 'BATU',
  'TOSCA', 'LANGIT', 'MALAM', 'ANGGUR',
] as const;
export const KAWAL_FONT_IDS = ['DEFAULT', 'NUNITO', 'MANROPE', 'LORA', 'MONO', 'READABLE'] as const;
/** FLOATING = pil melayang, MERGED = bilah menempel dengan cekungan untuk tombol tambah. */
export const NAV_STYLE_IDS = ['FLOATING', 'MERGED'] as const;
/** Letak tombol tambah, hanya untuk FLOATING. */
export const ADD_SIDE_IDS = ['LEFT', 'RIGHT'] as const;

export type KawalPaletteId = (typeof KAWAL_PALETTE_IDS)[number];
export type KawalFontId = (typeof KAWAL_FONT_IDS)[number];
export type NavStyleId = (typeof NAV_STYLE_IDS)[number];
export type AddSideId = (typeof ADD_SIDE_IDS)[number];

export interface KawalLook {
  palette: KawalPaletteId;
  font: KawalFontId;
  navStyle: NavStyleId;
  addSide: AddSideId;
}

export const DEFAULT_KAWAL_LOOK: KawalLook = {
  palette: 'HUTAN',
  font: 'DEFAULT',
  navStyle: 'FLOATING',
  addSide: 'RIGHT',
};

const OPTIONS: { [K in keyof KawalLook]: readonly KawalLook[K][] } = {
  palette: KAWAL_PALETTE_IDS,
  font: KAWAL_FONT_IDS,
  navStyle: NAV_STYLE_IDS,
  addSide: ADD_SIDE_IDS,
};

/** Membaca pilihan tersimpan; bagian yang hilang atau tidak dikenal kembali ke bawaan. */
export function parseLook(raw: string | undefined): KawalLook {
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') saved = parsed as Record<string, unknown>;
  } catch {
    // Data rusak: pakai bawaan.
  }
  const pick = <K extends keyof KawalLook>(key: K): KawalLook[K] =>
    OPTIONS[key].find((option) => option === saved[key]) ?? DEFAULT_KAWAL_LOOK[key];
  return { palette: pick('palette'), font: pick('font'), navStyle: pick('navStyle'), addSide: pick('addSide') };
}
