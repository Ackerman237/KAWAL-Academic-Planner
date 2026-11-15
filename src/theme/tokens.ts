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

  // Dark Mode Tokens (Master Plan §10.3)
  dark: {
    background: '#121316',
    surface: '#1C1D22',
    ink: '#F2EDE0',
    border: '#F2EDE0',
  },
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
  },
  button: {
    width: 4,
    height: 4,
    color: COLORS.ink,
  },
  badge: {
    width: 1,
    height: 1,
    color: COLORS.ink,
  },
  // Dark mode shadow: border-color offset
  darkCard: {
    width: 3,
    height: 3,
    color: COLORS.dark.border,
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

export const THEME = {
  colors: COLORS,
  typography: TYPOGRAPHY,
  shapes: SHAPES,
  shadows: SHADOWS,
  spacing: SPACING,
} as const;

export default THEME;
