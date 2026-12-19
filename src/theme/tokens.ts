/**
 * Sumber Kebenaran Desain Tunggal (Design Tokens SSOT)
 * Mengacu pada Restrained Neo-Brutalist Academic (design-refs/ dan Master Plan §10.3-§10.5).
 * Seluruh inkonsistensi Stitch telah distandardisasi di sini.
 *
 * Tema (terang/gelap) dipilih SEKALI saat aplikasi dibuka (lihat theme/scheme.ts).
 * Semua layar membaca `THEME.colors`, yang sudah berisi palet aktif.
 */
import {
  normalizeHexColor,
  resolveLaunchScheme,
  resolveLaunchDarkVariant,
  resolveLaunchLightVariant,
  resolveLaunchCustomAccent,
  type ColorScheme,
  type DarkVariant,
  type LightVariant,
} from './scheme.ts';

export interface ColorPalette {
  paper: string;
  surface: string;
  surfacePure: string;
  /** Teks utama, icon, border, dan bayangan keras. Di mode gelap berwarna krem. */
  ink: string;
  /** Warna border (garis tegas). Terang: hitam ink. Gelap: tulang redup agar tidak menyilaukan. */
  line: string;
  /** Warna bayangan keras (offset tanpa blur). */
  shadow: string;

  primary: string;
  coral: string;
  mint: string;
  periwinkle: string;
  /** Warna fungsional prioritas tugas (slider): rendah hijau, sedang kuning, tinggi merah. */
  priorityLow: string;
  priorityMid: string;
  priorityHigh: string;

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
  /** Teks/ikon di atas latar primary penuh (tombol utama, FAB, badge aktif). */
  onPrimary: string;
  /** Teks/ikon di atas latar coral penuh (mis. kartu hari Minggu, badge mendesak). */
  onCoral: string;
  /** Teks/ikon di atas latar mint penuh (badge selesai, centang). */
  onMint: string;

  /** Garis pemisah tegas (sumbu linimasa, batas kolom). */
  divider: string;
  /** Latar trek/pil netral (mis. latar indikator tab). */
  trackSoft: string;
  trackSoftDeep: string;
}

/** Trio warna prioritas: sama di semua tema agar makna hijau-kuning-merah tetap terbaca. */
const PRIORITY_COLORS = { low: '#A9D9C3', mid: '#FFD84D', high: '#FF705D' } as const;

/** Palet terang (Kertas Gading). */
export const LIGHT_COLORS: ColorPalette = {
  paper: '#F5F0E6', // Latar belakang canvas layar
  surface: '#FFFDF7', // Latar belakang kartu
  surfacePure: '#FFFFFF', // Latar belakang elemen murni putih
  ink: '#171717',
  line: '#171717',
  shadow: '#171717',

  // Status & Aksen Fungsional
  primary: '#FFD84D', // Electric Yellow: Nav aktif, tombol utama, FAB
  priorityLow: PRIORITY_COLORS.low,
  priorityMid: PRIORITY_COLORS.mid,
  priorityHigh: PRIORITY_COLORS.high,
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
  mutedFaint: '#707070',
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
  onPrimary: '#171717',
  onCoral: '#171717',
  onMint: '#171717',

  divider: '#DCDAD4',
  trackSoft: '#EBEBE9',
  trackSoftDeep: '#E2E2DF',
};

/**
 * 4 varian palet terang:
 * - IVORY (default): Kertas gading klasik KAWAL + kuning elektrik.
 * - SNOW: Putih bersih netral + kuning elektrik.
 * - SAGE: Kertas mint lembut yang tenang di mata.
 * - MONO_LIGHT: Hitam putih murni + status merah/hijau.
 */
export const LIGHT_VARIANTS: Record<LightVariant, ColorPalette> = {
  IVORY: LIGHT_COLORS,
  SNOW: {
    ...LIGHT_COLORS,
    paper: '#F6F8FB',
    surface: '#FFFFFF',
    surfacePure: '#FFFFFF',
    primary: '#60A5FA',
    onPrimary: '#171717',
    periwinkle: '#C7D2FE',
    surfaceVariant: '#E2E8F0',
    surfaceAlt: '#F1F5F9',
    surfaceSunken: '#EAEFF5',
    surfaceWarm: '#F1F5F9',
    surfaceCreamNote: '#F8FAFC',
    lineSand: '#E2E8F0',
    lineSandDeep: '#CBD5E1',
    tintYellow: '#DBEAFE',
    divider: '#CBD5E1',
    trackSoft: '#E2E8F0',
    trackSoftDeep: '#CBD5E1',
  },
  SAGE: {
    ...LIGHT_COLORS,
    paper: '#EEF4F0',
    surface: '#F9FCFA',
    surfacePure: '#FFFFFF',
    primary: '#8FD4B4',
    periwinkle: '#B8D4E8',
    surfaceVariant: '#DCE6DF',
    surfaceAlt: '#E6EFE9',
    surfaceSunken: '#DFE9E2',
    surfaceWarm: '#E8F0EB',
    surfaceCreamNote: '#F3F8F5',
    lineSand: '#D7E3DB',
    lineSandDeep: '#BFCFC5',
    tintYellow: '#DCF2E7',
    divider: '#C8D6CD',
    trackSoft: '#E1EBE4',
    trackSoftDeep: '#D3E0D7',
  },
  MONO_LIGHT: {
    ...LIGHT_COLORS,
    // Bayangan abu agar elemen berlatar hitam (primary) tetap terlihat punya bayangan, tidak menyatu.
    shadow: '#A1A1AA',
    paper: '#F4F4F5',
    surface: '#FFFFFF',
    surfacePure: '#FFFFFF',
    primary: '#171717',
    coral: '#CE2C31',
    mint: '#1F7A4D',
    periwinkle: '#E4E4E7',
    course: {
      periwinkle: '#E4E4E7',
      lilac: '#EAEAEF',
      pink: '#DFDFE4',
      sky: '#EDEDEF',
      peach: '#D4D4D8',
      stone: '#E5E5E5',
    },
    surfaceVariant: '#E4E4E7',
    surfaceAlt: '#F4F4F5',
    surfaceSunken: '#E4E4E7',
    surfaceWarm: '#EFEFF1',
    surfaceCreamNote: '#FAFAFA',
    lineSand: '#E4E4E7',
    lineSandDeep: '#D4D4D8',
    tintYellow: '#E4E4E7',
    tintPeriwinkle: '#E4E4E7',
    onPrimary: '#FFFFFF',
    onCoral: '#FFFFFF',
    onMint: '#FFFFFF',
    divider: '#D4D4D8',
    trackSoft: '#E4E4E7',
    trackSoftDeep: '#D4D4D8',
  },
};

/**
 * 4 varian palet gelap hitam-putih murni (tanpa undertone cokelat/sepia):
 * - GEIST (default): Pure grayscale R=G=B (referensi Vercel Geist) + status merah/hijau.
 * - OLED: Hitam paling gelap (#121212, bukan hitam pekat) + status merah/hijau.
 * - ZINC: Abu gelap dingin (referensi Linear/Tailwind Zinc) + status merah/hijau.
 * - MONO: Hitam putih murni tanpa warna status.
 */
export const DARK_VARIANTS: Record<DarkVariant, ColorPalette> = {
  GEIST: {
    paper: '#181818',
    surface: '#222222',
    surfacePure: '#2B2B2B',
    ink: '#F4F4F4',
    line: '#464646',
    shadow: '#0A0A0A',

    primary: '#F4C430',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#FF6B6B',
    mint: '#34D399',
    periwinkle: '#4B5587',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
    },

    muted: '#9CA3AF',
    mutedStrong: '#D1D5DB',
    mutedFaint: '#8B929E',
    inkSoft: '#E4E4E7',
    stoneDeep: '#B4B4BC',
    stoneMid: '#8A8A94',

    surfaceVariant: '#323232',
    surfaceAlt: '#272727',
    surfaceSunken: '#141414',
    surfaceWarm: '#202020',
    surfaceCreamNote: '#272727',
    lineSand: '#363636',
    lineSandDeep: '#464646',

    tintCoralSoft: '#3B2527',
    tintCoralPale: '#332123',
    tintCoralWash: '#2B1D1E',
    tintCoralShadow: '#4A292C',
    tintPeriwinkle: '#2F3448',
    tintYellow: '#38321F',
    coralInk: '#FF8585',
    onPrimary: '#171717',
    onCoral: '#171717',
    onMint: '#171717',

    divider: '#383840',
    trackSoft: '#2E2E34',
    trackSoftDeep: '#3B3B42',
  },
  OLED: {
    paper: '#121212',
    surface: '#1D1D1D',
    surfacePure: '#272727',
    ink: '#F5F5F5',
    line: '#474747',
    shadow: '#050505',

    primary: '#38BDF8',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#FB7185',
    mint: '#34D399',
    periwinkle: '#37486B',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
    },

    muted: '#94A3B8',
    mutedStrong: '#CBD5E1',
    mutedFaint: '#7E8C9F',
    inkSoft: '#E2E8F0',
    stoneDeep: '#A8B3C4',
    stoneMid: '#7D899C',

    surfaceVariant: '#2E2E2E',
    surfaceAlt: '#222222',
    surfaceSunken: '#0E0E0E',
    surfaceWarm: '#191919',
    surfaceCreamNote: '#212121',
    lineSand: '#303030',
    lineSandDeep: '#474747',

    tintCoralSoft: '#3D2229',
    tintCoralPale: '#331E23',
    tintCoralWash: '#291A1E',
    tintCoralShadow: '#4D2630',
    tintPeriwinkle: '#243047',
    tintYellow: '#1E3342',
    coralInk: '#FDA4AF',
    onPrimary: '#0B1120',
    onCoral: '#0B1120',
    onMint: '#0B1120',

    divider: '#333845',
    trackSoft: '#262A34',
    trackSoftDeep: '#333845',
  },
  ZINC: {
    paper: '#161B22',
    surface: '#1F2630',
    surfacePure: '#28313D',
    ink: '#F0F6FC',
    line: '#424E5E',
    shadow: '#090D12',

    primary: '#4ADE80',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#F87171',
    mint: '#4ADE80',
    periwinkle: '#384660',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
    },

    muted: '#94A3B8',
    mutedStrong: '#CBD5E1',
    mutedFaint: '#7E8E9F',
    inkSoft: '#DCE4EE',
    stoneDeep: '#AAB6C4',
    stoneMid: '#7F8E9F',

    surfaceVariant: '#2F3947',
    surfaceAlt: '#242C37',
    surfaceSunken: '#12161C',
    surfaceWarm: '#1C222B',
    surfaceCreamNote: '#222934',
    lineSand: '#313B49',
    lineSandDeep: '#424E5E',

    tintCoralSoft: '#3A2326',
    tintCoralPale: '#311F22',
    tintCoralWash: '#281B1D',
    tintCoralShadow: '#49282D',
    tintPeriwinkle: '#273345',
    tintYellow: '#1E3629',
    coralInk: '#FCA5A5',
    onPrimary: '#052E16',
    onCoral: '#090D12',
    onMint: '#052E16',

    divider: '#343F4E',
    trackSoft: '#28313E',
    trackSoftDeep: '#354050',
  },
  MONO: {
    paper: '#1C1C1C',
    surface: '#262626',
    surfacePure: '#303030',
    ink: '#EDEDED',
    line: '#484848',
    shadow: '#3D3D3D',

    primary: '#EDEDED',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#D4D4D4',
    mint: '#A3A3A3',
    periwinkle: '#3D3D3D',

    course: {
      periwinkle: '#383838',
      lilac: '#424242',
      pink: '#4C4C4C',
      sky: '#565656',
      peach: '#606060',
      stone: '#2E2E2E',
    },

    muted: '#999999',
    mutedStrong: '#B5B5B5',
    mutedFaint: '#898989',
    inkSoft: '#CCCCCC',
    stoneDeep: '#B0B0B0',
    stoneMid: '#858585',

    surfaceVariant: '#343434',
    surfaceAlt: '#2C2C2C',
    surfaceSunken: '#171717',
    surfaceWarm: '#222222',
    surfaceCreamNote: '#292929',
    lineSand: '#383838',
    lineSandDeep: '#454545',

    tintCoralSoft: '#343434',
    tintCoralPale: '#2E2E2E',
    tintCoralWash: '#292929',
    tintCoralShadow: '#404040',
    tintPeriwinkle: '#343434',
    tintYellow: '#383838',
    coralInk: '#E5E5E5',
    onPrimary: '#0A0A0A',
    onCoral: '#0A0A0A',
    onMint: '#0A0A0A',

    divider: '#3C3C3C',
    trackSoft: '#313131',
    trackSoftDeep: '#3B3B3B',
  },
};

/** Palet gelap default (Geist B&W + Status). */
export const DARK_COLORS: ColorPalette = DARK_VARIANTS.GEIST;
export type CourseColorKey = keyof ColorPalette['course'];

export function createOverlay(isDark: boolean) {
  const inkRgb = isDark ? '237, 237, 237' : '23, 23, 23';
  return {
    ink: (alpha: number) => (isDark ? `rgba(0, 0, 0, ${alpha})` : `rgba(23, 23, 23, ${alpha})`),
    tint: (alpha: number) => `rgba(${inkRgb}, ${alpha})`,
    coral: (alpha: number) => `rgba(255, 112, 93, ${alpha})`,
    black: (alpha: number) => `rgba(0, 0, 0, ${alpha})`,
  };
}

const RADIUS = {
  card: 8,
  input: 6,
  badge: 6,
  micro: 4,
  pill: 9999,
} as const;

export const TYPOGRAPHY = {
  fonts: {
    headline: 'SpaceGrotesk-Bold',
    headlineMedium: 'SpaceGrotesk-Medium',
    body: 'Inter-Regular',
    bodyMedium: 'Inter-Medium',
    bodyBold: 'Inter-Bold',
    /** Wordmark KAWAL dan judul di splash (Fredoka Bold: bulat, tebal, ramah). */
    display: 'Fredoka-Bold',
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

/**
 * Token popup (KawalSheet & KawalDialog). Nilai sheet mengikuti design-refs
 * (action-sheet-peringatan-bentrok): radius atas 10, padding 12/20/32, tombol tutup 32.
 */
export const MODAL = {
  /** Opasitas scrim tunggal untuk semua popup. */
  scrim: 0.5,
  /** Radius sudut atas sheet bawah. */
  sheetRadius: 10,
  /** Sisi tombol tutup (kotak berbingkai + bayangan keras). */
  closeSize: 32,
  /** Lebar dialog tengah. */
  dialogWidth: 420,
  /** Radius sudut dialog tengah (lebih lembut dari card biasa). */
  dialogRadius: 16,
  /** Jarak dialog ke tepi layar (kecil agar dialog melebar ke samping). */
  dialogMargin: 14,
  /** Ruang dalam dialog tengah. */
  dialogPadding: 24,
  dialogGap: 20,
  sheetPadding: { top: 12, horizontal: 20, bottom: 32 },
  /** Batas tinggi sheet terhadap tinggi layar. */
  sheetMaxHeight: 0.85,
  handle: { width: 40, height: 4 },
} as const;

/**
 * Token tutorial penggunaan pertama kali (KawalCoachmark).
 * Latar sengaja sangat tipis agar layar di belakang tetap terbaca; kartu boleh mepet tepi layar.
 */
export const COACHMARK = {
  /** Opasitas latar redup. */
  scrim: 0.38,
  /** Jarak kartu ke tepi layar (kecil agar kartu boleh mepet). */
  edgeMargin: 8,
  /** Jarak kartu ke elemen yang ditunjuk. */
  gap: 18,
  /** Lebar maksimum kartu. */
  maxWidth: 420,
  /** Sisi segitiga panah. */
  arrow: 16,
} as const;

/** Pilihan warna aksen cepat untuk kustomisasi warna mandiri. */
export const ACCENT_PRESETS: readonly string[] = [
  '#F4C430', // Gold Elektrik
  '#38BDF8', // Sky Cyan
  '#4ADE80', // Mint Segar
  '#FB7185', // Rose Coral
  '#C084FC', // Lilac
  '#FB923C', // Amber Peach
  '#818CF8', // Indigo Periwinkle
  '#171717', // Hitam Tegas
];

/** Pilih warna teks kontras (#171717 atau #FFFFFF) di atas warna latar HEX. */
export function computeContrastInk(hex: string): string {
  const clean = normalizeHexColor(hex);
  if (!clean) return '#171717';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.52 ? '#171717' : '#FFFFFF';
}

export function applyCustomAccent(palette: ColorPalette, accentHex: string | null | undefined): ColorPalette {
  const clean = normalizeHexColor(accentHex);
  if (!clean) return palette;
  return {
    ...palette,
    primary: clean,
    onPrimary: computeContrastInk(clean),
  };
}

export function buildTheme(
  scheme: ColorScheme,
  darkVariant: DarkVariant = 'GEIST',
  lightVariant: LightVariant = 'IVORY',
  customAccentHex: string | null = null
) {
  const isDark = scheme === 'dark';
  const base: ColorPalette = isDark ? DARK_VARIANTS[darkVariant] : LIGHT_VARIANTS[lightVariant];
  const active: ColorPalette = applyCustomAccent(base, customAccentHex);
  const colors = {
    ...active,
    dark: {
      background: DARK_COLORS.paper,
      surface: DARK_COLORS.surface,
      ink: DARK_COLORS.ink,
      border: DARK_COLORS.line,
    },
  };
  const shapes = {
    radius: RADIUS,
    border: {
      width: 2,
      color: colors.line,
    },
  };
  // Hard Neo-Brutalist Shadows (offset tanpa blur); warna mengikuti ink aktif
  const shadows = {
    card: {
      width: 3,
      height: 3,
      color: colors.shadow,
      boxShadow: `3px 3px 0px ${colors.shadow}`,
    },
    button: {
      width: 4,
      height: 4,
      color: colors.shadow,
      boxShadow: `4px 4px 0px ${colors.shadow}`,
    },
    sm: {
      width: 2,
      height: 2,
      color: colors.shadow,
      boxShadow: `2px 2px 0px ${colors.shadow}`,
    },
    badge: {
      width: 1,
      height: 1,
      color: colors.shadow,
      boxShadow: `1px 1px 0px ${colors.shadow}`,
    },
    /** Bayangan sheet yang menempel di bawah layar (offset ke atas). */
    sheetTop: {
      boxShadow: `0px -3px 0px ${colors.line}`,
    },
  };

  return {
    modal: MODAL,
    coachmark: COACHMARK,
    colors,
    typography: TYPOGRAPHY,
    shapes,
    shadows,
    spacing: SPACING,
    overlay: createOverlay(isDark),
    fab: FAB,
    motion: MOTION,
    isDark,
  };
}

export type AppTheme = ReturnType<typeof buildTheme>;

const INITIAL_LAUNCH_SCHEME = resolveLaunchScheme();
const INITIAL_THEME = buildTheme(
  INITIAL_LAUNCH_SCHEME,
  resolveLaunchDarkVariant(),
  resolveLaunchLightVariant(),
  resolveLaunchCustomAccent(INITIAL_LAUNCH_SCHEME)
);

export const COLOR_SCHEME: ColorScheme = INITIAL_THEME.isDark ? 'dark' : 'light';
export const IS_DARK: boolean = INITIAL_THEME.isDark;
/** Palet aktif + alias `dark` untuk domain/theme.ts dan test. */
export const COLORS = INITIAL_THEME.colors;
/**
 * Warna overlay transparan (alpha) — dihitung dari warna dasar token.
 * - `ink`: scrim/penggelap latar modal (selalu gelap, hitam pekat di mode gelap).
 * - `tint`: garis halus, placeholder, dan teks redup; mengikuti warna `ink` aktif.
 */
export const OVERLAY = INITIAL_THEME.overlay;
export const SHAPES = INITIAL_THEME.shapes;
export const SHADOWS = INITIAL_THEME.shadows;
export const THEME = INITIAL_THEME;

export default THEME;


