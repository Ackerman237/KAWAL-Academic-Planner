/**
 * Sumber Kebenaran Desain Tunggal (Design Tokens SSOT)
 * Mengacu pada Restrained Neo-Brutalist Academic (design-refs/ dan Master Plan §10.3-§10.5).
 * Seluruh inkonsistensi Stitch telah distandardisasi di sini.
 */

export const COLORS = {
  // Palet Utama (Light Mode)
  paper: '#F5F0E6', // Latar belakang canvas layar
  surface: '#FFFDF7', // Latar belakang kartu
  surfacePure: '#FFFFFF', // Latar belakang elemen murni putih
  ink: '#171717', // Teks utama, icon, border, dan bayangan keras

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

  // Dark Mode Tokens (Master Plan §10.3)
  dark: {
    background: '#121316',
    surface: '#1C1D22',
    ink: '#F2EDE0',
    border: '#F2EDE0',
  },
} as const;

/**
 * Warna overlay transparan (alpha) — dihitung dari warna dasar token.
 */
export const OVERLAY = {
  ink: (alpha: number) => `rgba(23, 23, 23, ${alpha})`,
  coral: (alpha: number) => `rgba(255, 112, 93, ${alpha})`,
  black: (alpha: number) => `rgba(0, 0, 0, ${alpha})`,
} as const;

export type CourseColorKey = keyof typeof COLORS.course;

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
  // Hard Neo-Brutalist Shadows (offset tanpa blur)
  card: {
    width: 3,
    height: 3,
    color: COLORS.ink,
    boxShadow: '3px 3px 0px #171717',
  },
  button: {
    width: 4,
    height: 4,
    color: COLORS.ink,
    boxShadow: '4px 4px 0px #171717',
  },
  sm: {
    width: 2,
    height: 2,
    color: COLORS.ink,
    boxShadow: '2px 2px 0px #171717',
  },
  badge: {
    width: 1,
    height: 1,
    color: COLORS.ink,
    boxShadow: '1px 1px 0px #171717',
  },
  // Dark mode shadow: border-color offset
  darkCard: {
    width: 3,
    height: 3,
    color: COLORS.dark.border,
    boxShadow: '3px 3px 0px #404040',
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
} as const;

export default THEME;
