/**
 * Sumber Kebenaran Desain Tunggal (Design Tokens SSOT)
 * Mengacu pada Restrained Neo-Brutalist Academic (design-refs/ dan Master Plan §10.3-§10.5).
 * Seluruh inkonsistensi Stitch telah distandardisasi di sini.
 *
 * Tema (terang/gelap) dipilih SEKALI saat aplikasi dibuka (lihat theme/scheme.ts).
 * Semua layar membaca `THEME.colors`, yang sudah berisi palet aktif.
 */
import { resolveLaunchScheme } from './scheme.ts';

export interface ColorPalette {
  paper: string;
  surface: string;
  surfacePure: string;
  /** Teks utama, icon, border, dan bayangan keras. Di mode gelap berwarna krem. */
  ink: string;

  primary: string;
  coral: string;
  mint: string;
  periwinkle: string;

  course: {
    periwinkle: string;
    lilac: string;
    pink: string;
    sky: string;
    peach: string;
    stone: string;
  };

  muted: string;
  mutedStrong: string;
  mutedFaint: string;
  inkSoft: string;
  stoneDeep: string;
  stoneMid: string;

  surfaceVariant: string;
  surfaceAlt: string;
  surfaceSunken: string;
  surfaceWarm: string;
  surfaceCreamNote: string;
  lineSand: string;
  lineSandDeep: string;

  tintCoralSoft: string;
  tintCoralPale: string;
  tintCoralWash: string;
  tintCoralShadow: string;
  tintPeriwinkle: string;
  tintYellow: string;
  coralInk: string;

  /** Garis pemisah tegas (sumbu linimasa, batas kolom). */
  divider: string;
  /** Latar trek/pil netral (mis. latar indikator tab). */
  trackSoft: string;
  trackSoftDeep: string;
}

/** Palet terang (Kertas Gading). */
export const LIGHT_COLORS: ColorPalette = {
  paper: '#F5F0E6', // Latar belakang canvas layar
  surface: '#FFFDF7', // Latar belakang kartu
  surfacePure: '#FFFFFF', // Latar belakang elemen murni putih
  ink: '#171717',

  // Status & Aksen Fungsional
  primary: '#FFD84D', // Electric Yellow: Nav aktif, tombol utama, FAB
  coral: '#FF705D', // Coral: HANYA untuk tugas terlambat, darurat, bentrok
  mint: '#A9D9C3', // Mint: HANYA untuk status selesai / centang tugas
  periwinkle: '#B8C9FF', // Aksen sekunder

  // Warna Kategori Mata Kuliah (Tersendiri agar tidak bentrok dengan warna status)
  course: {
    periwinkle: '#B8C9FF',
    lilac: '#D8C4F5',
    pink: '#F7BFD8',
    sky: '#A9DAEA',
    peach: '#FFCBA4',
    stone: '#D9D4C7',
  },

  // Netral teks sekunder & garis halus (dari layar Stitch)
  muted: '#666666',
  mutedStrong: '#555555',
  mutedFaint: '#888888',
  inkSoft: '#444444',
  stoneDeep: '#57534E',
  stoneMid: '#78716C',

  // Permukaan turunan (Stitch screens)
  surfaceVariant: '#E5E2E1', // Kartu jadwal dibatalkan (Stitch kalender-rabu-dibatalkan)
  surfaceAlt: '#F6F3F2',
  surfaceSunken: '#F0EDED',
  surfaceWarm: '#F3EFE6',
  surfaceCreamNote: '#F9F7F2',
  lineSand: '#EAE6DB',
  lineSandDeep: '#C5C1B8',

  // Tint status & kategori (Stitch screens)
  tintCoralSoft: '#FFDAD5',
  tintCoralPale: '#FFE5E0',
  tintCoralWash: '#FFF2F0',
  tintCoralShadow: '#FFD1CA',
  tintPeriwinkle: '#DAE2FF',
  tintYellow: '#FFF8DB',
  coralInk: '#8A1B12',

  divider: '#DCDAD4',
  trackSoft: '#EBEBE9',
  trackSoftDeep: '#E2E2DF',
};

/**
 * Palet gelap (Master Plan §10.3, design-refs/code/beranda-dark-mode.html).
 * Dasar (latar, kartu, teks krem) mengikuti desain Beranda gelap. Aksen sengaja
 * diredupkan dan dibuat cukup gelap agar teks krem tetap terbaca (kontras >= 4.5:1)
 * dan tidak menyilaukan mata; tanpa warna putih atau pastel terang.
 */
export const DARK_COLORS: ColorPalette = {
  paper: '#121316',
  surface: '#1C1D22',
  surfacePure: '#22242A',
  ink: '#F2EDE0',

  primary: '#7D6408',
  coral: '#A3392B',
  mint: '#2F6B54',
  periwinkle: '#3F4F94',

  course: {
    periwinkle: '#3F4F94',
    lilac: '#5B4A8A',
    pink: '#8A3F62',
    sky: '#2C6478',
    peach: '#8A5A34',
    stone: '#4A463C',
  },

  muted: '#A8A296',
  mutedStrong: '#BDB7A9',
  mutedFaint: '#8C877D',
  inkSoft: '#D3CDBD',
  stoneDeep: '#BDB7A9',
  stoneMid: '#9B958A',

  surfaceVariant: '#2A2C32',
  surfaceAlt: '#26282F',
  surfaceSunken: '#17181C',
  surfaceWarm: '#1F1F22',
  surfaceCreamNote: '#202126',
  lineSand: '#34363D',
  lineSandDeep: '#4A4D55',

  tintCoralSoft: '#3A1F1B',
  tintCoralPale: '#331C19',
  tintCoralWash: '#2A1A18',
  tintCoralShadow: '#3F211D',
  tintPeriwinkle: '#1F2540',
  tintYellow: '#2B2610',
  coralInk: '#FF9A8C',

  divider: '#3A3D45',
  trackSoft: '#2E3036',
  trackSoftDeep: '#383A41',
};

export const COLOR_SCHEME = resolveLaunchScheme();
export const IS_DARK = COLOR_SCHEME === 'dark';

const ACTIVE: ColorPalette = IS_DARK ? DARK_COLORS : LIGHT_COLORS;

/** Palet aktif + alias `dark` untuk domain/theme.ts dan test. */
export const COLORS = {
  ...ACTIVE,
  dark: {
    background: DARK_COLORS.paper,
    surface: DARK_COLORS.surface,
    ink: DARK_COLORS.ink,
    border: DARK_COLORS.ink,
  },
} as const;

/**
 * Warna overlay transparan (alpha) — dihitung dari warna dasar token.
 * - `ink`: scrim/penggelap latar modal (selalu gelap, hitam pekat di mode gelap).
 * - `tint`: garis halus, placeholder, dan teks redup; mengikuti warna `ink` aktif.
 */
const INK_RGB = IS_DARK ? '242, 237, 224' : '23, 23, 23';

export const OVERLAY = {
  ink: (alpha: number) => (IS_DARK ? `rgba(0, 0, 0, ${alpha})` : `rgba(23, 23, 23, ${alpha})`),
  tint: (alpha: number) => `rgba(${INK_RGB}, ${alpha})`,
  coral: (alpha: number) => `rgba(255, 112, 93, ${alpha})`,
  black: (alpha: number) => `rgba(0, 0, 0, ${alpha})`,
} as const;

export type CourseColorKey = keyof ColorPalette['course'];

export const TYPOGRAPHY = {
  fonts: {
    headline: 'SpaceGrotesk-Bold',
    headlineMedium: 'SpaceGrotesk-Medium',
    body: 'Inter-Regular',
    bodyMedium: 'Inter-Medium',
    bodyBold: 'Inter-Bold',
  },
  sizes: {
    displayLg: { fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
    headlineMd: { fontSize: 20, lineHeight: 26, letterSpacing: -0.25 },
    titleMd: { fontSize: 17, lineHeight: 22, letterSpacing: 0 },
    titleSm: { fontSize: 15, lineHeight: 20, letterSpacing: 0 },
    bodyLg: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
    bodyMd: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
    bodySm: { fontSize: 12, lineHeight: 16, letterSpacing: 0 },
    labelMd: { fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
    labelSm: { fontSize: 11, lineHeight: 14, letterSpacing: 0.5 },
  },
} as const;

export const SHAPES = {
  radius: {
    card: 8,
    input: 6,
    badge: 6,
    micro: 4,
    pill: 9999,
  },
  border: {
    width: 2,
    color: COLORS.ink,
  },
} as const;

export const SHADOWS = {
  // Hard Neo-Brutalist Shadows (offset tanpa blur); warna mengikuti ink aktif
  card: {
    width: 3,
    height: 3,
    color: COLORS.ink,
    boxShadow: `3px 3px 0px ${COLORS.ink}`,
  },
  button: {
    width: 4,
    height: 4,
    color: COLORS.ink,
    boxShadow: `4px 4px 0px ${COLORS.ink}`,
  },
  sm: {
    width: 2,
    height: 2,
    color: COLORS.ink,
    boxShadow: `2px 2px 0px ${COLORS.ink}`,
  },
  badge: {
    width: 1,
    height: 1,
    color: COLORS.ink,
    boxShadow: `1px 1px 0px ${COLORS.ink}`,
  },
  /** Bayangan sheet yang menempel di bawah layar (offset ke atas). */
  sheetTop: {
    boxShadow: `0px -3px 0px ${COLORS.ink}`,
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  bottomNavHeight: 64,
  bottomNavClearance: 112,
} as const;

/**
 * Token Tombol Aksi Tambah Cepat (FAB) Neo-brutalist.
 * Dipusatkan di sini agar ukuran tombol dan bayangannya mudah disesuaikan sewaktu-waktu.
 */
export const FAB = {
  containerSize: 56,
  buttonSize: 52,
  offsetY: -16,
  shadowOffset: 4,
} as const;

/**
 * Token gerak (motion). Karakter brutalist: tegas, pendek, tanpa membal.
 * Semua animasi layar memakai durasi dari sini agar terasa seragam.
 */
export const MOTION = {
  duration: {
    press: 90, // tekan / lepas tombol
    fast: 150, // pindah tab, tutup menu
    base: 200, // buka menu, modal
    slow: 280, // transisi layar penuh
  },
  stagger: 30, // jeda antar item daftar saat masuk (ms)
  staggerMaxItems: 6, // item setelahnya muncul serentak
} as const;

export const THEME = {
  colors: COLORS,
  typography: TYPOGRAPHY,
  shapes: SHAPES,
  shadows: SHADOWS,
  spacing: SPACING,
  overlay: OVERLAY,
  fab: FAB,
  motion: MOTION,
  isDark: IS_DARK,
} as const;

export default THEME;
