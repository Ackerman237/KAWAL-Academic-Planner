import { DEFAULT_KAWAL_LOOK, type KawalFontId, type KawalLook, type KawalPaletteId } from './look.ts';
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
  ink: string;
  line: string;
  shadow: string;

  primary: string;
  coral: string;
  mint: string;
  periwinkle: string;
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
  onPrimary: string;
  onCoral: string;
  onMint: string;

  divider: string;
  trackSoft: string;
  trackSoftDeep: string;
}

const PRIORITY_COLORS = { low: '#A9D9C3', mid: '#FFD84D', high: '#FF705D' } as const;

export const LIGHT_COLORS: ColorPalette = {
  paper: '#F5F0E6',
  surface: '#FFFDF7',
  surfacePure: '#FFFFFF',
  ink: '#171717',
  line: '#171717',
  shadow: '#171717',

  primary: '#FFD84D',
  priorityLow: PRIORITY_COLORS.low,
  priorityMid: PRIORITY_COLORS.mid,
  priorityHigh: PRIORITY_COLORS.high,
  coral: '#FF705D',
  mint: '#A9D9C3',
  periwinkle: '#B8C9FF',

  course: {
    periwinkle: '#B8C9FF',
    lilac: '#D8C4F5',
    pink: '#F7BFD8',
    sky: '#A9DAEA',
    peach: '#FFCBA4',
    stone: '#D9D4C7',
  },

  muted: '#666666',
  mutedStrong: '#555555',
  mutedFaint: '#707070',
  inkSoft: '#444444',
  stoneDeep: '#57534E',
  stoneMid: '#78716C',

  surfaceVariant: '#E5E2E1',
  surfaceAlt: '#F6F3F2',
  surfaceSunken: '#F0EDED',
  surfaceWarm: '#F3EFE6',
  surfaceCreamNote: '#F9F7F2',
  lineSand: '#EAE6DB',
  lineSandDeep: '#C5C1B8',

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
  bottomNavClearance: 112,
} as const;

export const MOTION = {
  duration: {
    press: 90,
    fast: 150,
    base: 200,
    slow: 280,
  },
  stagger: 30,
  staggerMaxItems: 6,
} as const;

export const MODAL = {
  scrim: 0.5,
  sheetRadius: 10,
  closeSize: 32,
  dialogWidth: 420,
  dialogRadius: 16,
  dialogMargin: 14,
  dialogPadding: 24,
  dialogGap: 20,
  sheetPadding: { top: 12, horizontal: 20, bottom: 32 },
  sheetMaxHeight: 0.85,
  handle: { width: 40, height: 4 },
} as const;

export const ACCENT_PRESETS: readonly string[] = [
  '#F4C430',
  '#38BDF8',
  '#4ADE80',
  '#FB7185',
  '#C084FC',
  '#FB923C',
  '#818CF8',
  '#171717',
];

// ---------------------------------------------------------------------------
// Token redesain (Figma "New KAWAL"). Layar yang sudah pindah memakai `theme.kawal`;
// token di atas hanya untuk layar legacy dan dihapus setelah layar terakhir pindah.
// Varian dan aksen kustom lama tidak berlaku di sini; pilihannya ada di `KawalLook`.
// ---------------------------------------------------------------------------

export interface KawalColors {
  bg: string;
  surface: string;
  surfaceSunken: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  onPrimaryFaint: string;
  onPrimaryTile: string;
  text: string;
  textMuted: string;
  line: string;
  accent: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  noteBg: string;
}

export const KAWAL_LIGHT: KawalColors = {
  bg: '#F3EFE4',
  surface: '#FBF9F3',
  surfaceSunken: '#ECE7D9',
  primary: '#264236',
  primarySoft: '#D8DEC9',
  onPrimary: '#F7F4EA',
  onPrimaryFaint: '#F7F4EA24',
  onPrimaryTile: '#F7F4EA29',
  text: '#1E2A23',
  textMuted: '#6F776B',
  line: '#E2DDCD',
  accent: '#C98A4B',
  danger: '#B5473A',
  dangerSoft: '#F2D9D2',
  warning: '#8A6414',
  warningSoft: '#F3E3B5',
  info: '#2F5D6B',
  infoSoft: '#CFE0EA',
  noteBg: '#E9E5D8',
};

export const KAWAL_DARK: KawalColors = {
  bg: '#141C18',
  surface: '#1D2823',
  surfaceSunken: '#222F29',
  primary: '#A9C4A0',
  primarySoft: '#2A3A31',
  onPrimary: '#14201A',
  onPrimaryFaint: '#14201A24',
  onPrimaryTile: '#14201A29',
  text: '#EDEBE0',
  textMuted: '#9AA597',
  line: '#2C3A33',
  accent: '#D9A066',
  danger: '#E0867A',
  dangerSoft: '#3A2420',
  warning: '#E0B45A',
  warningSoft: '#3A3018',
  // Belum ada warna gelap untuk "info" di Figma: sementara memakai textMuted dan surfaceSunken gelap.
  info: '#9AA597',
  infoSoft: '#222F29',
  noteBg: '#1E2A23',
};

export interface KawalPalette {
  light: KawalColors;
  dark: KawalColors;
  /** Nada tengah, hanya untuk contoh warna di pemilih palet. */
  mid: { light: string; dark: string };
}

// Delapan palet (20:3613 terang, 20:3679 gelap). Dari Figma: bg, primary, primarySoft, mid.
// Kartu, garis, dan teks diturunkan dari Hutan: selisih terang dan kontrasnya sama, nuansanya ikut bg.
// Mode gelap memakai latar Hutan untuk semua palet, seperti di Figma.
export const KAWAL_PALETTES: Record<KawalPaletteId, KawalPalette> = {
  HUTAN: { light: KAWAL_LIGHT, dark: KAWAL_DARK, mid: { light: '#6F776B', dark: '#6F8A77' } },
  LAUT: {
    light: {
      ...KAWAL_LIGHT, bg: '#EEF5F6', surface: '#F9FDFD', surfaceSunken: '#E4EDEE', line: '#D8E2E4', noteBg: '#E2EAEC',
      text: '#1E272A', textMuted: '#5D7C86', primary: '#2F5D6B', primarySoft: '#CFE3E8',
    },
    dark: { ...KAWAL_DARK, primary: '#8FC1CF', primarySoft: '#22343A' },
    mid: { light: '#6B8A94', dark: '#5F8793' },
  },
  ZAITUN: {
    light: {
      ...KAWAL_LIGHT, bg: '#F4F5EA', surface: '#FDFEF8', surfaceSunken: '#ECEDE0', line: '#E2E3D4', noteBg: '#EAEBDE',
      text: '#272A1E', textMuted: '#737C4E', primary: '#5E6B2E', primarySoft: '#E0E5C2',
    },
    dark: { ...KAWAL_DARK, primary: '#BCC87E', primarySoft: '#2E3420' },
    mid: { light: '#8A9560', dark: '#7E8A52' },
  },
  MAWAR: {
    light: {
      ...KAWAL_LIGHT, bg: '#F8EEF0', surface: '#FEF9FA', surfaceSunken: '#F0E4E6', line: '#E6D8DB', noteBg: '#EEE2E5',
      text: '#2A1E20', textMuted: '#966972', primary: '#8E4A57', primarySoft: '#F0D9DD',
    },
    dark: { ...KAWAL_DARK, primary: '#D9929F', primarySoft: '#3A2A2E' },
    mid: { light: '#B58891', dark: '#A5707A' },
  },
  BIRU: {
    light: {
      ...KAWAL_LIGHT, bg: '#EEF3F9', surface: '#F8FBFE', surfaceSunken: '#E4EAF1', line: '#D8DFE7', noteBg: '#E2E8EF',
      text: '#1E242A', textMuted: '#647892', primary: '#2F5A8A', primarySoft: '#D3E1F1',
    },
    dark: { ...KAWAL_DARK, primary: '#8DB4E0', primarySoft: '#222F3F' },
    mid: { light: '#6E8DB3', dark: '#5F86B3' },
  },
  UNGU: {
    light: {
      ...KAWAL_LIGHT, bg: '#F1EFF8', surface: '#FAF9FE', surfaceSunken: '#E7E5F0', line: '#DCD9E6', noteBg: '#E6E3EE',
      text: '#211E2A', textMuted: '#796E9C', primary: '#5B4B8A', primarySoft: '#DDD7EF',
    },
    dark: { ...KAWAL_DARK, primary: '#B3A6E0', primarySoft: '#2D2840' },
    mid: { light: '#8B80B0', dark: '#7F72B0' },
  },
  JINGGA: {
    light: {
      ...KAWAL_LIGHT, bg: '#F8F1EA', surface: '#FFFBF7', surfaceSunken: '#F1E8DF', line: '#E7DDD3', noteBg: '#EEE6DE',
      text: '#2A231E', textMuted: '#8A715C', primary: '#A8632F', primarySoft: '#F1DCC6',
    },
    dark: { ...KAWAL_DARK, primary: '#E0A574', primarySoft: '#3C2E22' },
    mid: { light: '#C79A74', dark: '#B07C52' },
  },
  BATU: {
    light: {
      ...KAWAL_LIGHT, bg: '#EFF1F3', surface: '#FAFBFC', surfaceSunken: '#E5E8EB', line: '#DADDE0', noteBg: '#E4E6E8',
      text: '#1E242A', textMuted: '#6C7781', primary: '#3F4B57', primarySoft: '#D9DEE3',
    },
    dark: { ...KAWAL_DARK, primary: '#A9B6C2', primarySoft: '#2A3139' },
    mid: { light: '#7C8791', dark: '#7C8791' },
  },
};

export const KAWAL_SPACE = { s4: 4, s8: 8, s12: 12, s16: 16, s20: 20, s24: 24 } as const;

export const KAWAL_RADIUS = { sm: 12, tile: 14, field: 16, md: 20, card: 24, lg: 28, pill: 999 } as const;

export const KAWAL_BORDER = { thin: 1, strong: 1.5 } as const;

// Navbar melayang, tombol tambah, dan panel "Tambah baru".
export const KAWAL_NAV = {
  barHeight: 62,
  sideMargin: 20,
  bottomMargin: 24,
  // Jarak pil ke tombol tambah: sama dengan sideMargin, menyusut sampai minGap di layar yang lebih sempit dari fullGapFrom.
  minGap: 7,
  fullGapFrom: 360,
  // Di bawah lebar ini tab terpilih memakai jarak dalam yang lebih rapat.
  compactBelow: 380,
  fab: 64,
  panelWidth: 300,
  panelLift: 83,
  tail: { width: 56, height: 46, side: 18, lift: 68 },
  // Ekor untuk tombol di kiri (44:4491).
  tailLeft: { height: 48, lift: 66 },
  // Bilah menempel dengan cekungan (44:3935) dan popup-nya (44:4097).
  merged: {
    height: 72,
    padding: 14,
    fab: 58,
    fabBottom: 43,
    fabIcon: 34,
    fabStroke: 1.76,
    notch: 104,
    tabIcon: 18,
    tabGap: 6,
    tabPaddingX: 8,
    idleWidth: 36,
    idleGap: 16,
    panelBottom: 133,
    tailBottom: 106,
    tailHeight: 30,
  },
  scrimOpacity: 0.8,
  lockedOpacity: 0.55,
} as const;

// Tirai di belakang lembar dan dialog (warna teks terang, 35%).
export const KAWAL_SCRIM = 'rgba(30, 42, 35, 0.35)';

export const KAWAL_SIZE = {
  touch: 44,
  handle: { width: 40, height: 4 },
  badge: 18,
  noteBottom: 40,
  dialogMargin: 36,
  dialogMaxWidth: 420,
} as const;

export const KAWAL_FONTS = {
  title: 'Poppins-SemiBold',
  body: 'DMSans-Regular',
  bodyMedium: 'DMSans-Medium',
  bodySemiBold: 'DMSans-SemiBold',
  bodyBold: 'DMSans-Bold',
} as const;

// Enam pilihan font (spesifikasi di docs/notes/kalender-redesign-catatan.md). Lora hanya untuk judul.
export type KawalFonts = Record<keyof typeof KAWAL_FONTS, string>;
export const KAWAL_FONT_SETS: Record<KawalFontId, KawalFonts> = {
  DEFAULT: KAWAL_FONTS,
  NUNITO: {
    title: 'Nunito-Bold',
    body: 'Nunito-Medium',
    bodyMedium: 'Nunito-Medium',
    bodySemiBold: 'Nunito-SemiBold',
    bodyBold: 'Nunito-Bold',
  },
  MANROPE: {
    title: 'Manrope-SemiBold',
    body: 'Manrope-Medium',
    bodyMedium: 'Manrope-Medium',
    bodySemiBold: 'Manrope-SemiBold',
    bodyBold: 'Manrope-Bold',
  },
  LORA: { ...KAWAL_FONTS, title: 'Lora-SemiBold' },
  MONO: {
    title: 'JetBrainsMono-Bold',
    body: 'JetBrainsMono-Regular',
    bodyMedium: 'JetBrainsMono-Medium',
    bodySemiBold: 'JetBrainsMono-Bold',
    bodyBold: 'JetBrainsMono-Bold',
  },
  READABLE: {
    title: 'AtkinsonHyperlegible-Bold',
    body: 'AtkinsonHyperlegible-Regular',
    bodyMedium: 'AtkinsonHyperlegible-Regular',
    bodySemiBold: 'AtkinsonHyperlegible-Bold',
    bodyBold: 'AtkinsonHyperlegible-Bold',
  },
};

// Tanpa lineHeight berarti "Auto" di Figma.
export const KAWAL_TEXT = {
  greeting: { fontFamily: KAWAL_FONTS.title, fontSize: 30, lineHeight: 38, letterSpacing: -0.5 },
  screenTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 26 },
  barTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 24 },
  previewTime: { fontFamily: KAWAL_FONTS.title, fontSize: 34 },
  previewBadge: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 10 },
  cardTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 24 },
  monthTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  eyebrow: { fontFamily: KAWAL_FONTS.body, fontSize: 13 },
  weekday: { fontFamily: KAWAL_FONTS.body, fontSize: 12 },
  dayNumber: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 15 },
  sectionTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 20, letterSpacing: -0.2 },
  itemTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 16 },
  noticeTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 14 },
  agendaTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 17 },
  timelineHour: { fontFamily: KAWAL_FONTS.title, fontSize: 14 },
  bodyStrong: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 15, lineHeight: 20 },
  bodyMedium: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 14 },
  bodySmall: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 13 },
  subtitle: { fontFamily: KAWAL_FONTS.body, fontSize: 14 },
  label: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 12 },
  badge: { fontFamily: KAWAL_FONTS.bodyBold, fontSize: 11 },
  button: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 15 },
  buttonSmall: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 14 },
  chip: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 13 },
  fieldLabel: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 13 },
  input: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 15 },
  inputMultiline: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 14 },
  formBarTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 17 },
  sheetTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 18 },
  panelItem: { fontFamily: KAWAL_FONTS.title, fontSize: 15 },
  tourTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 19 },
  tourBody: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 14, lineHeight: 21 },
  tipTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 17 },
  helpTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 28 },
  panelHint: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 11 },
  emptyBody: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 13, lineHeight: 19 },
  detailTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 22 },
  conflictHead: { fontFamily: KAWAL_FONTS.bodyBold, fontSize: 13 },
  sessionTitle: { fontFamily: KAWAL_FONTS.title, fontSize: 20 },
  sessionSection: { fontFamily: KAWAL_FONTS.title, fontSize: 15 },
  sessionEyebrow: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 10 },
  sessionBody: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 12, lineHeight: 17 },
  sessionHint: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 11.5, lineHeight: 15 },
  reasonChip: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 12 },
  timeLabel: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 11 },
  timeValue: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 16 },
  sectionLabel: { fontFamily: KAWAL_FONTS.bodyBold, fontSize: 12 },
  meta: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 12 },
  barAction: { fontFamily: KAWAL_FONTS.bodySemiBold, fontSize: 16 },
  breakDesc: { fontFamily: KAWAL_FONTS.bodyMedium, fontSize: 12.5, lineHeight: 18 },
} as const;

export type KawalText = {
  [K in keyof typeof KAWAL_TEXT]: {
    [P in keyof (typeof KAWAL_TEXT)[K]]: (typeof KAWAL_TEXT)[K][P] extends number ? number : string;
  };
};

function fontSizeFor(font: KawalFontId, name: string, size: number, isBody: boolean): number {
  if (font === 'MONO') return name === 'screenTitle' ? 24 : size >= 13 ? size - 1 : size;
  // Lencana angka tetap kecil: kotaknya berukuran pasti.
  if (font === 'READABLE' && isBody && size >= 12) return Math.max(13, size);
  return size;
}

/** Gaya teks untuk satu pilihan font: keluarga huruf berganti, tata letak tetap. */
export function kawalTextFor(font: KawalFontId): KawalText {
  if (font === 'DEFAULT') return KAWAL_TEXT;
  const set = KAWAL_FONT_SETS[font];
  const roles = Object.keys(KAWAL_FONTS) as (keyof KawalFonts)[];
  return Object.fromEntries(
    Object.entries(KAWAL_TEXT).map(([name, style]) => {
      const role = roles.find((key) => KAWAL_FONTS[key] === style.fontFamily) ?? 'body';
      return [
        name,
        { ...style, fontFamily: set[role], fontSize: fontSizeFor(font, name, style.fontSize, role !== 'title') },
      ];
    })
  ) as KawalText;
}

export const KAWAL_TASKS = {
  top: 24,
  bottom: 120,
  gap: 16,
  listGap: 10,
  headerHeight: 60,
  headerIcon: 20,
  filterDot: { size: 8, top: 8, left: 30 },
  cardPadding: 16,
  cardGap: 10,
  check: 22,
  checkBorder: 2,
  checkIcon: 14,
  dueIcon: 14,
  dueGap: 6,
  buttonPadding: 10,
  emptyTile: 72,
  emptyIcon: 32,
  emptyPadding: 28,
  // Mode pilih: bingkai dan tanda kartu terpilih, lalu bilah "Arsipkan".
  selectBorder: 2,
  selectMark: { size: 28, inset: 14, offsetRight: 16, icon: 16 },
  archiveBar: { height: 64, tile: 36, icon: 18, padding: 14 },
} as const;

// Lembar detail tugas (26:9992, 26:10154).
export const KAWAL_DETAIL = {
  closeButton: 32,
  closeIcon: 16,
  pillHeight: 24,
  pillPadding: 10,
  courseHeight: 52,
  courseRadius: 18,
  courseTile: 36,
  icon: 18,
  dueRadius: 22,
  duePadding: 18,
  dueButtonHeight: 28,
  notesMinHeight: 92,
  buttonHeight: 56,
} as const;

// Lembar filter dan chip filter aktif (44:2228, 44:1955).
export const KAWAL_FILTER = {
  closeButton: 32,
  closeIcon: 16,
  buttonHeight: 50,
  resetWidth: 110,
  chipHeight: 32,
  chipIcon: 14,
  pillPadding: 10,
} as const;

// Layar pencarian (44:1916, 44:2532, 44:2601).
export const KAWAL_SEARCH = {
  top: 52,
  inputHeight: 48,
  inputIcon: 18,
  clear: 20,
  clearIcon: 12,
  sectionGap: 22,
  groupRadius: 22,
  rowHeight: 60,
  rowTile: 40,
  rowIcon: 20,
  chevron: 16,
  dividerInset: 60,
  hintHeight: 38,
  hintIcon: 14,
  tileHeight: 84,
  tileHeightBare: 76,
  buttonHeight: 50,
  emptyTile: 72,
  emptyIcon: 32,
} as const;

// Daftar mata kuliah (15:1168) dan keadaan kosongnya (23:9259).
export const KAWAL_COURSES = {
  top: 24,
  gap: 16,
  listGap: 12,
  bottom: 120,
  cardGap: 8,
  metaGap: 6,
  metaIcon: 14,
  pillPaddingY: 9,
  pillPaddingX: 14,
  emptyHeight: 320,
  emptyTile: 72,
  emptyIcon: 32,
} as const;

// Detail mata kuliah (16:1477).
export const KAWAL_COURSE_DETAIL = {
  top: 24,
  gap: 20,
  bottom: 40,
  headGap: 6,
  sectionGap: 10,
  rowRadius: 16,
  rowPaddingY: 14,
  rowTextGap: 2,
  backIcon: 22,
  actionIcon: 20,
  chevron: 16,
} as const;

// Pertemuan per mata kuliah (40:1176, 41:1279, 41:1573 sampai 41:1694).
export const KAWAL_MEETING = {
  rowPadding: 14,
  rowGap: 10,
  number: 36,
  icon: 22,
  mark: 16,
  plus: 18,
  chipPaddingX: 14,
  chipGap: 6,
  noteLine: 21,
  track: 6,
  actionInset: 34,
  emptyPaddingY: 28,
  infoIcon: 14,
  formGap: 18,
  sourceTile: 40,
  sourceIcon: 20,
  sheetNoteLine: 18,
} as const;

// Pengaturan "Arsip Tugas Selesai" (26:10555).
export const KAWAL_ARCHIVE = {
  optionHeight: 80,
  optionPadding: 18,
  radio: 24,
  radioIcon: 14,
  noteIcon: 18,
  noteLine: 18,
  noteTop: 26,
  howTop: 30,
  howPadding: 20,
  stepTop: 27,
  stepGap: 12,
  stepDot: 26,
  stepInset: 14,
  captionLine: 15,
} as const;

// Pengaturan (31:1345), Bahasa (16:2689): baris menu, kartu pilihan, dan catatan.
export const KAWAL_SETTINGS = {
  rowPadding: 14,
  rowGap: 14,
  textGap: 2,
  radio: 24,
  radioIcon: 14,
  radioBorder: 2,
  noteIcon: 18,
  noteGap: 10,
  notePadding: 14,
  tile: 44,
  tileIcon: 22,
  chevron: 18,
  dot: 10,
  dotGap: 7,
  sectionGap: 14,
  modeHeight: 46,
  swatchGap: 10,
  swatchHeight: 80,
  swatchSize: 44,
  swatchRadius: 18,
  swatchBorder: 2,
  fontHeight: 84,
  fontSample: 26,
  navCard: { height: 132, padding: 12, gap: 12, preview: 68, bar: { width: 96, height: 22 }, button: 24, gapX: 8 },
  segmentHeight: 44,
} as const;

// Onboarding (22:6317 sampai 22:6590).
export const KAWAL_ONBOARDING = {
  top: 4,
  progressGap: 12,
  segment: 4,
  stepGap: 20,
  titleSize: 28,
  titleGap: 6,
  subtitleGap: 8,
  bodyTop: 28,
  chipsTop: 24,
  icon: 24,
  choice: { height: 148, gap: 14, tile: 56, tileRadius: 18, icon: 28, titleSize: 22, check: 28, checkIcon: 16 },
  stageHeight: 52,
  gradeHeight: 84,
  semester: { height: 60, gapX: 10, gapY: 12, columns: 4 },
  gradeColumns: 3,
  buttonHeight: 54,
  buttonText: 16,
  fieldGap: 18,
  fieldIcon: 18,
  previewY: 14,
  previewLabelSize: 11,
  noteTop: 20,
  period: { paddingTop: 18, paddingBottom: 8, boxTop: 16, boxHeight: 64, boxX: 14, boxY: 10, boxGap: 10, pillTop: 12, pillHeight: 28, smallSize: 11 },
  avatar: { size: 140, top: 44, letter: 64, badge: 52, badgeBorder: 3, badgeRight: 8, badgeBottom: -2 },
  galleryTop: 40,
  permission: { height: 92, gap: 12, tile: 56, icon: 26 },
  summary: { paddingY: 18, dividerTop: 12, dividerBottom: 4 },
} as const;

// Kartu profil di Beranda (15:662).
export const KAWAL_PROFILE_DATA = {
  titleSize: 26,
  gap: 8,
  rowHeight: 60,
  tile: 40,
  tileRadius: 14,
  tileIdle: '#ECE7D9',
  icon: 20,
  check: 24,
  checkIcon: 14,
  fillWidth: 56,
  fillHeight: 30,
  bar: 6,
  close: 36,
} as const;

export const KAWAL_PROFILE = {
  width: 270,
  // Jarak dari tepi atas isi hero ke kartu (114 - 64).
  offsetTop: 50,
  paddingX: 14,
  gap: 10,
  identityGap: 3,
  avatar: 56,
  avatarIcon: 24,
  photoIcon: 14,
  menuGap: 2,
  itemHeight: 38,
  itemGap: 14,
  icon: 20,
  dotPull: 7,
  scrimOpacity: 0.35,
} as const;

// Lembar sesi dan layar "Pindahkan Pertemuan".
export const KAWAL_SESSION = {
  screenTop: 48,
  closeButton: 32,
  closeIcon: 16,
  iconTile: 42,
  moveIcon: 20,
  chevron: 18,
  infoIcon: 18,
  chipHeight: 24,
  noteRadius: 15,
  noteIcon: 14,
  fieldHeight: 52,
  timeHeight: 60,
  modeHeight: 44,
  modeIcon: 16,
  reasonHeight: 38,
  noteHeight: 92,
  buttonHeight: 54,
} as const;

export const KAWAL_CALENDAR = {
  top: 64,
  bottom: 120,
  gap: 20,
  dayWidth: 40,
  dayHeight: 44,
  // Lingkaran penuh dengan angka di tengah; titik menempel di bawah angka tanpa menggesernya.
  dayCircle: 40,
  dayDot: 4,
  dayDotBottom: 4,
  // Figma 40; di HP "08:00" terpotong dua baris, jadi dilebarkan.
  timeWidth: 44,
  spineWidth: 16,
  spineDot: 14,
  rowGap: 16,
  emptyIcon: 64,
  swipeDistance: 48,
  handleHeight: 16,
  handleIcon: 16,
  earlyRowHeight: 44,
  detailLabelWidth: 90,
  actionHeight: 40,
  atur: { width: 64, height: 32 },
  groupPadding: 10,
  // Tidak ada di Figma, usulan disetujui 2026-12-24: garis jam sekarang dan jadwal yang sudah lewat.
  nowDot: 8,
  nowLine: 2,
  doneOpacity: 0.55,
  doneIcon: 14,
  navIdleMs: 2500,
} as const;

export const KAWAL_HOME = {
  heroTop: 20,
  heroBottom: 24,
  /** Latar tombol dan label di kartu sambutan hijau tua. */
  heroFaint: '#F7F4EA24',
  // Kartu geser Beranda.
  cardAutoMs: 6000,
  cardMinHeight: 150,
  ticketSide: 76,
  dot: 6,
  dotActive: 18,
  ring: { size: 92, stroke: 11 },
  barWidth: 16,
  barMax: 66,
  barMin: 4,
  contentTop: 28,
  contentBottom: 120,
  sectionGap: 24,
  taskCardGap: 20,
  emptyIcon: 72,
  updateDot: 14,
} as const;

// Form tugas (16:1581), pemilih tanggal (16:1653), jam (16:1725), dan lembar pengingat (26:11219).
export const KAWAL_FORM = {
  top: 24,
  bottom: 40,
  gap: 18,
  icon: 18,
  chevron: 16,
  pickerPadding: 14,
  check: { size: 20, radius: 6, icon: 14 },
  segmentPad: 3,
  segmentGap: 2,
  chipGap: 8,
  optionHeight: 48,
  errorGap: 6,
  day: 40,
  dayIcon: 22,
  // Form jadwal dan ujian (16:1943, 16:2391).
  dayChip: { height: 40, gap: 6 },
  dateBox: 44,
  // Form mata kuliah dan aktivitas pribadi (26:10939, 26:11109).
  toggle: { width: 46, height: 28, knob: 22, pad: 3 },
  // Form "Semester baru" (20:2870).
  toggleSmall: { width: 44, height: 26, knob: 20, pad: 3 },
  toggleLarge: { width: 50, height: 30, knob: 24, pad: 3 },
  toggleRow: { height: 56, radius: 18 },
  timeCard: 60,
  tallDateBox: 56,
  categoryChip: 40,
  deleteLink: { icon: 16, gap: 6 },
  notice: { icon: 20, gap: 10, padding: 14, textGap: 4 },
  wheel: { row: 44, selected: 52, width: 96, colon: 20, near: 22, far: 18, current: 30 },
  stepper: { button: 40, value: 56, icon: 18, number: 17 },
  reminder: { presetHeight: 44, unitHeight: 30, rowHeight: 46, pill: 60, pillHeight: 30, remove: 16, doneHeight: 54 },
} as const;

// Layar Semester (16:2784), form "Semester baru" (20:2848), dialog hapus (20:2874).
export const KAWAL_SEMESTER = {
  top: 24,
  bottom: 40,
  gap: 14,
  cardPadding: 18,
  cardGap: 14,
  headGap: 2,
  pillPaddingY: 6,
  pillPaddingX: 12,
  dateGap: 10,
  datePadding: 12,
  actionPadding: 12,
  addPadding: 15,
  addIcon: 18,
  hintIcon: 16,
  formGap: 16,
  formDateHeight: 68,
  formDatePadding: 14,
  savePadding: 16,
} as const;

// Lembar "Pengaturan Jeda Istirahat" (26:12623, 26:12849, 26:13076).
export const KAWAL_BREAK = {
  headerLift: 8,
  cardRadius: 22,
  cardMinHeight: 88,
  cardPadding: 14,
  cardGap: 12,
  tile: 40,
  tileIcon: 20,
  sectionTop: 20,
  labelGap: 8,
  blockGap: 14,
  rowHeight: 60,
  rowPadding: 16,
  chipHeight: 38,
  chipPadding: 14,
  chipBorder: 1.2,
  inputHeight: 50,
  buttonPadding: 18,
} as const;

// Cadangan & Penyimpanan (26:12062, 26:12154, 26:12236) dan dialognya (26:12329).
export const KAWAL_BACKUP = {
  top: 24,
  bottom: 40,
  gap: 16,
  headerGap: 6,
  headerLift: 2,
  cardPadding: 18,
  cardGap: 12,
  disconnectedGap: 18,
  buttonGap: 10,
  headSpace: 6,
  fileHeadSpace: 8,
  tile: 48,
  tileIcon: 24,
  dbIcon: 22,
  buttonIcon: 16,
  buttonPadding: 15,
  smallButtonPadding: 13,
  chipPaddingY: 10,
  chipPaddingX: 16,
  boxRadius: 18,
  boxPadding: 14,
  boxIconGap: 8,
  noteGap: 4,
  emptyGap: 5,
  rowTop: 5,
  rowBottom: 13,
  rowGap: 2,
  countsGap: 14,
  barHeight: 6,
  barFill: 0.57,
  barMs: 1100,
  dimPrimary: 0.6,
  dimSecondary: 0.45,
  dialogTile: 44,
  dialogTileRadius: 15,
  dialogIcon: 22,
  dialogPadding: 22,
  dialogTitleTop: 12,
  dialogMessageTop: 3,
  dialogActionsTop: 14,
  dialogActionsGap: 8,
} as const;

// Tentang (20:3152).
export const KAWAL_ABOUT = {
  top: 24,
  bottom: 40,
  gap: 14,
  identityPadding: 8,
  identityGap: 8,
  logo: 72,
  logoRadius: 22,
  logoMark: 35,
  cardPadding: 18,
  cardGap: 8,
  versionPaddingY: 16,
} as const;

// Popup pembaruan (20:2935) dan lembar unduhan (20:3181, 20:3350, 20:3422, 20:3494).
export const KAWAL_UPDATE = {
  dialogMargin: 30,
  dialogPadding: 20,
  dialogGap: 14,
  popupMaxHeight: '88%',
  popupHeroPadding: 28,
  popupHeroGap: 6,
  popupTile: 72,
  popupIcon: 34,
  notesRadius: 20,
  notesPadding: 16,
  notesGap: 12,
  notesMinHeight: 160,
  sheetNotesMaxHeight: 320,
  tile: 48,
  tileIcon: 24,
  headGap: 14,
  textGap: 2,
  bullet: 6,
  bulletTop: 6,
  bulletGap: 10,
  barHeight: 10,
  actionGap: 10,
} as const;

// Layar Notifikasi (24:9836, 24:9876, 24:9933).
export const KAWAL_NOTIF = {
  top: 24,
  bottom: 40,
  gap: 14,
  cardPadding: 18,
  cardGap: 10,
  statusGap: 14,
  rowGap: 12,
  textGap: 2,
  switchTextGap: 4,
  tile: 36,
  tileRadius: 12,
  tileIcon: 18,
  fixPaddingY: 8,
  pillPaddingY: 8,
  pillPaddingX: 12,
  batteryRadius: 28,
  batteryPadding: { top: 18, side: 20, bottom: 8 },
  batteryGap: 14,
  togglePaddingY: 10,
  toggleIcon: 16,
  brandGap: 8,
  brandHeight: 32,
  brandPaddingX: 16,
  brandBorder: 1.2,
  tipRadius: 18,
  tipPadding: { y: 12, x: 14 },
  batteryButtonPaddingY: 11,
  batteryLinkPaddingY: 8,
} as const;

// Layar Nada & Layar Alarm (24:9742). Kartu pratinjau memakai warna layar alarm (tetap di mode gelap).
export const KAWAL_ALARM = {
  screen: { bg: '#264236', text: '#F7F4EA', soft: '#D8DEC9', accent: '#FFD84D' },
  top: 24,
  bottom: 40,
  previewTop: 20,
  previewRadius: 28,
  previewPadding: { y: 16, x: 20 },
  previewHintWidth: 250,
  previewTextGap: 4,
  badge: { height: 24, width: 92, top: 22 },
  play: 44,
  playIcon: 18,
  sectionTop: 24,
  labelGap: 6,
  cardGap: 16,
  cardRadius: 22,
  switchPaddingY: 10,
  switchPaddingX: 16,
  switchTextGap: 5,
  listPadding: 16,
  optionPaddingY: 12,
  optionGap: 14,
  radio: 24,
  radioBorder: 1.6,
  radioIcon: 14,
  rowPlay: 36,
  rowPlayIcon: 14,
  devicePaddingX: 14,
  devicePaddingY: 12,
  deviceTile: 44,
  deviceTileIcon: 20,
  deviceGap: 12,
  chevron: 18,
  divider: 1,
} as const;

// Notifikasi kecil "tersimpan" (tidak ada di Figma; disetujui pemilik 2026-12-24).
export const KAWAL_TOAST = { durationMs: 3000, fadeMs: 180, rise: 16, icon: 18 } as const;

// Bayangan lembut navbar dan tombol tambah.
// Cerita pembuka (22:5774). Selalu hijau tua, juga di mode gelap. Angka dalam satuan bingkai 390 x 844.
export const KAWAL_STORY = {
  text: '#F3EFE4',
  line: '#FFD84D',
  tag: { quiz: '#FBF9F3', practicum: '#F3E3B5', task: '#F2D9D2', meeting: '#D8DEC9', exam: '#FFD84D' },
  tool: { pen: '#F2D9D2', cap: '#D8DEC9', nib: '#FBF9F3', ruler: '#F3E3B5', ink: '#264236' },
  tagInk: '#1E2A23',
  tagDot: '#264236',
  captionSize: 30,
  captionOpacity: 0.95,
  tagIcon: 17,
  tagGap: 5,
  tagTextSize: 14.4,
  hourSize: 17,
  hourOpacity: 0.9,
  taglineSize: 21,
  taglineOpacity: 0.85,
  buttonSize: 20,
  linkSize: 17,
  skipOpacity: 0.7,
  skipHeight: 44,
} as const;

// Tur awal (23:8169 sampai 23:8405, 23:8998 sampai 23:9434) dan gelembung tips (23:8589).
export const KAWAL_TOUR = {
  scrim: '#14201A',
  scrimOpacity: 0.7,
  // Lubang sorotan: jarak dari tepi elemen.
  pad: 6,
  fabPad: 8,
  tab: 64,
  ring: 2.4,
  pulse: 1.2,
  pulseInset: 5,
  pulseColor: '#FFD84D59',
  pulseMs: 1200,
  enterMs: 220,
  rise: 8,
  cardWidth: 330,
  cardHeight: 226,
  cardRadius: 28,
  margin: 16,
  gap: 26,
  tail: 18,
  tailRadius: 4,
  tile: 44,
  tileRadius: 15,
  tileIcon: 22,
  dot: 6,
  dotActive: 18,
  dotGap: 5,
  titleTop: 14,
  bodyTop: 1,
  line: 1.2,
  backIcon: 20,
  nextGap: 6,
  nextPadding: 22,
  nextIcon: 16,
  tapIcon: 18,
  tapPadding: 14,
  tip: {
    width: 310,
    height: 168,
    radius: 26,
    padding: 18,
    tile: 40,
    icon: 20,
    button: 40,
    buttonPadding: 25,
    gap: 27,
    tailOut: 12,
    handle: { width: 48, height: 6, pulseWidth: 72, pulseHeight: 22, pulseColor: '#FFD84D80', bottom: 23 },
  },
} as const;

// Kartu "Misi pertama" di Beranda (23:8831).
export const KAWAL_MISSION = {
  padding: 12,
  rowGap: 6,
  headTop: 6,
  headSide: 8,
  headBottom: 4,
  ring: 52,
  ringStroke: 5,
  close: 28,
  closeIcon: 14,
  row: 52,
  rowRadius: 18,
  rowBorder: 1.2,
  mark: 24,
  markBorder: 1.6,
  checkIcon: 14,
  textGap: 2,
  start: 30,
  chevron: 18,
} as const;

// Pusat bantuan (23:8868).
export const KAWAL_HELP = {
  backPull: 10,
  backIcon: 24,
  search: 48,
  searchTop: 6,
  searchGap: 10,
  icon: 18,
  check: 16,
  tourPadding: 18,
  tourGap: 14,
  tourTile: 48,
  tourIcon: 24,
  tourButton: 22,
  tourButtonTop: 11,
  tourButtonPadding: 18,
  sectionTop: 22,
  labelGap: 6,
  groupRadius: 22,
  row: 56,
  rowPadding: 14,
  tile: 36,
  badge: 24,
  badgePadding: 9,
  dividerInset: 46,
  tipGap: 2,
} as const;

// Masukan (tanpa gambar Figma; memakai ukuran komponen yang sudah ada).
export const KAWAL_FEEDBACK = {
  cardPadding: 14,
  tile: 44,
  icon: 20,
  areaGap: 6,
  mainHeight: 88,
  detailHeight: 44,
  sendIcon: 18,
  menuIcon: 22,
} as const;

export const KAWAL_SHADOWS = {
  spotlight: { boxShadow: '0px 0px 16px rgba(255, 216, 77, 0.55)' },
  tour: { boxShadow: '0px 14px 34px rgba(0, 0, 0, 0.22)' },
  tipHandle: { boxShadow: '0px 0px 12px rgba(255, 216, 77, 0.7)' },
  mission: { boxShadow: '0px 6px 20px rgba(0, 0, 0, 0.06)' },
  dialog: { boxShadow: '0px 10px 26px rgba(0, 0, 0, 0.18)' },
  floating: { boxShadow: '0px 8px 24px rgba(31, 41, 36, 0.1)' },
  // Digambar mengikuti cekungan, bukan sebagai boxShadow.
  mergedBar: { color: '#1F2924', opacity: 0.1, blur: 16, lift: 4 },
  mergedFab: { boxShadow: '0px 6px 14px rgba(31, 41, 36, 0.28)' },
  panel: { boxShadow: '0px 12px 32px rgba(31, 41, 36, 0.1)' },
  actionBar: { boxShadow: '0px 10px 26px rgba(0, 0, 0, 0.25)' },
  popover: { boxShadow: '0px 14px 36px rgba(31, 41, 36, 0.2)' },
} as const;

export function buildKawalTheme(isDark: boolean, look: KawalLook = DEFAULT_KAWAL_LOOK) {
  return {
    look,
    colors: KAWAL_PALETTES[look.palette][isDark ? 'dark' : 'light'],
    // Kepala Beranda tetap gelap di kedua mode; di palet Hutan sama dengan warna splash.
    hero: { bg: KAWAL_PALETTES[look.palette].light.primary, soft: KAWAL_PALETTES[look.palette].light.primarySoft },
    space: KAWAL_SPACE,
    radius: KAWAL_RADIUS,
    border: KAWAL_BORDER,
    scrim: KAWAL_SCRIM,
    size: KAWAL_SIZE,
    nav: KAWAL_NAV,
    home: KAWAL_HOME,
    tasks: KAWAL_TASKS,
    detail: KAWAL_DETAIL,
    filter: KAWAL_FILTER,
    search: KAWAL_SEARCH,
    archive: KAWAL_ARCHIVE,
    semester: KAWAL_SEMESTER,
    breakSheet: KAWAL_BREAK,
    toast: KAWAL_TOAST,
    notif: KAWAL_NOTIF,
    alarm: KAWAL_ALARM,
    tour: KAWAL_TOUR,
    mission: KAWAL_MISSION,
    help: KAWAL_HELP,
    feedback: KAWAL_FEEDBACK,
    about: KAWAL_ABOUT,
    update: KAWAL_UPDATE,
    backup: KAWAL_BACKUP,
    settings: KAWAL_SETTINGS,
    profile: KAWAL_PROFILE,
    profileData: KAWAL_PROFILE_DATA,
    onboarding: KAWAL_ONBOARDING,
    courses: KAWAL_COURSES,
    courseDetail: KAWAL_COURSE_DETAIL,
    meeting: KAWAL_MEETING,
    form: KAWAL_FORM,
    calendar: KAWAL_CALENDAR,
    session: KAWAL_SESSION,
    fonts: KAWAL_FONT_SETS[look.font],
    text: kawalTextFor(look.font),
    shadows: KAWAL_SHADOWS,
  };
}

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
  customAccentHex: string | null = null,
  look: KawalLook = DEFAULT_KAWAL_LOOK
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
    sheetTop: {
      boxShadow: `0px -3px 0px ${colors.line}`,
    },
  };

  return {
    modal: MODAL,
    colors,
    typography: TYPOGRAPHY,
    shapes,
    shadows,
    spacing: SPACING,
    overlay: createOverlay(isDark),
    motion: MOTION,
    isDark,
    kawal: buildKawalTheme(isDark, look),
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
export const COLORS = INITIAL_THEME.colors;
export const OVERLAY = INITIAL_THEME.overlay;
export const SHAPES = INITIAL_THEME.shapes;
export const SHADOWS = INITIAL_THEME.shadows;
export const THEME = INITIAL_THEME;

export default THEME;


