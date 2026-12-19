/**
 * Sumber Kebenaran Desain Tunggal (Design Tokens SSOT)
 * Mengacu pada Restrained Neo-Brutalist Academic (design-refs/ dan Master Plan §10.3-§10.5).
 * Seluruh inkonsistensi Stitch telah distandardisasi di sini.
 *
 * Tema (terang/gelap) dipilih SEKALI saat aplikasi dibuka (lihat theme/scheme.ts).
 * Semua layar membaca `THEME.colors`, yang sudah berisi palet aktif.
 */
import {
  resolveLaunchScheme,
  resolveLaunchDarkVariant,
  resolveLaunchLightVariant,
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
    paper: '#F7F7F8',
    surface: '#FFFFFF',
    surfacePure: '#FFFFFF',
    surfaceVariant: '#E4E4E7',
    surfaceAlt: '#F4F4F5',
    surfaceSunken: '#EEEEF0',
    surfaceWarm: '#F4F4F5',
    surfaceCreamNote: '#FAFAFA',
    lineSand: '#E4E4E7',
    lineSandDeep: '#D4D4D8',
    tintYellow: '#FEF9C3',
    divider: '#D4D4D8',
    trackSoft: '#E4E4E7',
    trackSoftDeep: '#D4D4D8',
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
    paper: '#1C1C1C',
    surface: '#262626',
    surfacePure: '#303030',
    ink: '#EDEDED',
    line: '#454545',
    shadow: '#3B3B3B',

    primary: '#EDEDED',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#E5484D',
    mint: '#30A46C',
    periwinkle: '#3D3D3D',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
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

    tintCoralSoft: '#382526',
    tintCoralPale: '#322324',
    tintCoralWash: '#2C2122',
    tintCoralShadow: '#45292B',
    tintPeriwinkle: '#343434',
    tintYellow: '#383838',
    coralInk: '#FF7B7E',
    onPrimary: '#0A0A0A',
    onCoral: '#0A0A0A',
    onMint: '#0A0A0A',

    divider: '#3C3C3C',
    trackSoft: '#313131',
    trackSoftDeep: '#3B3B3B',
  },
  OLED: {
    paper: '#121212',
    surface: '#212121',
    surfacePure: '#2C2C2C',
    ink: '#F5F5F5',
    line: '#4F4F4F',
    shadow: '#3E3E3E',

    primary: '#F5F5F5',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#FF453A',
    mint: '#34C759',
    periwinkle: '#383838',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
    },

    muted: '#949494',
    mutedStrong: '#B8B8B8',
    mutedFaint: '#868686',
    inkSoft: '#D1D1D1',
    stoneDeep: '#B0B0B0',
    stoneMid: '#808080',

    surfaceVariant: '#313131',
    surfaceAlt: '#262626',
    surfaceSunken: '#121212',
    surfaceWarm: '#1C1C1C',
    surfaceCreamNote: '#242424',
    lineSand: '#343434',
    lineSandDeep: '#454545',

    tintCoralSoft: '#402224',
    tintCoralPale: '#361F20',
    tintCoralWash: '#2C1C1D',
    tintCoralShadow: '#4F2629',
    tintPeriwinkle: '#303030',
    tintYellow: '#343434',
    coralInk: '#FF7D75',
    onPrimary: '#000000',
    onCoral: '#000000',
    onMint: '#000000',

    divider: '#383838',
    trackSoft: '#2C2C2C',
    trackSoftDeep: '#383838',
  },
  ZINC: {
    paper: '#1B1B1D',
    surface: '#232326',
    surfacePure: '#2A2A2E',
    ink: '#FAFAFA',
    line: '#44444C',
    shadow: '#37373E',

    primary: '#FAFAFA',
    priorityLow: PRIORITY_COLORS.low,
    priorityMid: PRIORITY_COLORS.mid,
    priorityHigh: PRIORITY_COLORS.high,
    coral: '#F43F5E',
    mint: '#34D399',
    periwinkle: '#393941',

    course: {
      periwinkle: '#3F4F8F',
      lilac: '#6A4A93',
      pink: '#8C4166',
      sky: '#2A6580',
      peach: '#8A4F2A',
      stone: '#555555',
    },

    muted: '#A1A1AA',
    mutedStrong: '#C2C2CA',
    mutedFaint: '#878790',
    inkSoft: '#D4D4D8',
    stoneDeep: '#B4B4BC',
    stoneMid: '#8A8A94',

    surfaceVariant: '#323239',
    surfaceAlt: '#28282D',
    surfaceSunken: '#171719',
    surfaceWarm: '#202023',
    surfaceCreamNote: '#26262A',
    lineSand: '#35353B',
    lineSandDeep: '#44444C',

    tintCoralSoft: '#38262A',
    tintCoralPale: '#312226',
    tintCoralWash: '#2A1F22',
    tintCoralShadow: '#452B32',
    tintPeriwinkle: '#303036',
    tintYellow: '#34343A',
    coralInk: '#FB7185',
    onPrimary: '#09090B',
    onCoral: '#09090B',
    onMint: '#09090B',

    divider: '#393940',
    trackSoft: '#2D2D33',
    trackSoftDeep: '#393941',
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
    /** Wordmark KAWAL di splash (Bricolage Grotesque 800, bobot asli tanpa trik garis tepi). */
    display: 'BricolageGrotesque-ExtraBold',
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

export function buildTheme(
  scheme: ColorScheme,
  darkVariant: DarkVariant = 'GEIST',
  lightVariant: LightVariant = 'IVORY'
) {
  const isDark = scheme === 'dark';
  const active: ColorPalette = isDark ? DARK_VARIANTS[darkVariant] : LIGHT_VARIANTS[lightVariant];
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

const INITIAL_THEME = buildTheme(
  resolveLaunchScheme(),
  resolveLaunchDarkVariant(),
  resolveLaunchLightVariant()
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


