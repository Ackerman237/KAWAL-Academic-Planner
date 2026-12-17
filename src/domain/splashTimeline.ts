/**
 * Garis waktu animasi splash KAWAL. Murni matematika (tanpa React), dipakai di UI thread
 * Reanimated lewat direktif 'worklet' dan bisa diuji di Node.
 * Angka waktu, jarak, dan kurva easing diambil dari design-refs/svg/kawal-splash-first.svg
 * dan kawal-splash-launch.svg (satuan jarak = satuan viewBox 1080x1920).
 */

export type Bezier = readonly [number, number, number, number];
/** [mulai detik, durasi detik] */
export type Seg = readonly [number, number];

export const EASE_EXPO: Bezier = [0.19, 1, 0.22, 1];
export const EASE_SOFT: Bezier = [0.16, 1, 0.3, 1];
export const EASE_SWEEP: Bezier = [0.37, 0, 0.22, 1];
export const EASE_SHUTTER_FIRST: Bezier = [0.22, 1, 0.36, 1];
export const EASE_SHUTTER_LAUNCH: Bezier = [0.76, 0, 0.24, 1];
export const EASE_LINEAR: Bezier = [0, 0, 1, 1];

/** Easing cubic-bezier seperti CSS. p dan hasil di rentang 0..1. */
export function bezierEase(p: number, x1: number, y1: number, x2: number, y2: number): number {
  'worklet';
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (x1 === y1 && x2 === y2) return p;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let t = p;
  for (let i = 0; i < 6; i++) {
    const x = ((ax * t + bx) * t + cx) * t - p;
    const d = (3 * ax * t + 2 * bx) * t + cx;
    if (Math.abs(x) < 1e-6 || Math.abs(d) < 1e-6) break;
    t -= x / d;
  }
  if (t < 0 || t > 1 || Math.abs(((ax * t + bx) * t + cx) * t - p) > 1e-4) {
    let lo = 0;
    let hi = 1;
    t = p;
    for (let i = 0; i < 24; i++) {
      const x = ((ax * t + bx) * t + cx) * t;
      if (x < p) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
  }
  return ((ay * t + by) * t + cy) * t;
}

/** Kemajuan 0..1 sebuah segmen pada waktu t (detik), sudah di-ease. */
export function seg(t: number, s: Seg, e: Bezier = EASE_LINEAR): number {
  'worklet';
  const raw = (t - s[0]) / s[1];
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  return bezierEase(raw, e[0], e[1], e[2], e[3]);
}

/** Interpolasi linear. */
export function mix(a: number, b: number, p: number): number {
  'worklet';
  return a + (b - a) * p;
}

type Row = readonly [number, number, number, number];

/** Jatuh bola merah dengan pantulan (kawal-splash-first, 1,10 detik). Hasil: [translateY, skalaX, skalaY, opacity]. */
export function dotDrop(p: number): [number, number, number, number] {
  'worklet';
  const opacity = p <= 0 ? 0 : p >= 0.1 ? 1 : p / 0.1;
  const k0: Row = [0, -820, 0.95, 1.05];
  const k1: Row = [0.48, 0, 1, 1];
  const k2: Row = [0.6, 0, 1.22, 0.78];
  const k3: Row = [0.74, -30, 0.95, 1.06];
  const k4: Row = [0.86, 0, 1.07, 0.93];
  const k5: Row = [0.93, -7, 0.98, 1.02];
  const k6: Row = [1, 0, 1, 1];
  const keys: Row[] = [k0, k1, k2, k3, k4, k5, k6];
  const eases: Row[] = [
    [0.42, 0, 0.85, 0.52],
    [0.22, 1, 0.36, 1],
    [0.22, 1, 0.36, 1],
    [0.42, 0, 0.8, 0.45],
    [0.22, 1, 0.36, 1],
    [0.22, 1, 0.36, 1],
  ];
  if (p <= 0) return [k0[1], k0[2], k0[3], opacity];
  if (p >= 1) return [0, 1, 1, 1];
  for (let i = 0; i < 6; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (p <= b[0]) {
      const e = eases[i]!;
      const q = bezierEase((p - a[0]) / (b[0] - a[0]), e[0], e[1], e[2], e[3]);
      return [mix(a[1], b[1], q), mix(a[2], b[2], q), mix(a[3], b[3], q), opacity];
    }
  }
  return [0, 1, 1, 1];
}

/** Ketukan bola merah pada pembukaan biasa (kawal-splash-launch, 0,45 detik). Hasil: [skalaX, skalaY]. */
export function dotTick(p: number): [number, number] {
  'worklet';
  if (p <= 0 || p >= 1) return [1, 1];
  const ks: (readonly [number, number, number])[] = [
    [0, 1, 1],
    [0.35, 1.22, 0.9],
    [0.7, 0.95, 1.06],
    [1, 1, 1],
  ];
  for (let i = 0; i < 3; i++) {
    const a = ks[i]!;
    const b = ks[i + 1]!;
    if (p <= b[0]) {
      const q = bezierEase((p - a[0]) / (b[0] - a[0]), 0.16, 1, 0.3, 1);
      return [mix(a[1], b[1], q), mix(a[2], b[2], q)];
    }
  }
  return [1, 1];
}

/** Denyut cincin alarm: opacity naik ke 0,72 lalu hilang, skala membesar. Hasil: [opacity, skala]. */
export function ringPulse(p: number, endScale: number): [number, number] {
  'worklet';
  if (p <= 0 || p >= 1) return [0, 1];
  if (p < 0.15) {
    const q = bezierEase(p / 0.15, 0.16, 1, 0.3, 1);
    return [0.72 * q, mix(1, 1.12, q)];
  }
  const q = bezierEase((p - 0.15) / 0.85, 0.16, 1, 0.3, 1);
  return [0.72 * (1 - q), mix(1.12, endScale, q)];
}

export interface SplashTimings {
  variant: 'first' | 'launch';
  /** Detik sampai shutter terakhir selesai (tutup splash). */
  total: number;
  /** Detik tepat sebelum shutter mulai: semua elemen sudah utuh (untuk mode tanpa animasi). */
  settled: number;
  showGuides: boolean;
  /** Jarak awal emblem sebelum naik (satuan viewBox). */
  heroLiftFrom: number;
  heroLift: Seg;
  /** Emblem muncul memudar (opacity) agar tidak tiba-tiba hadir; DONE = tanpa fade. */
  heroFade: Seg;
  guideV: Seg;
  guideH: Seg;
  corner: Seg;
  squircle: Seg;
  shadow: Seg;
  blueSweep: Seg;
  ruler: Seg;
  ticks: readonly Seg[];
  chevDraw: Seg;
  chevSweep: Seg;
  dot: Seg;
  rings: readonly Seg[];
  ringEndScale: number;
  letters: readonly Seg[];
  letterEase: Bezier;
  pill: Seg;
  pillText: Seg;
  tag: Seg;
  /** Dua balok warna (kuning, biru) naik menutup layar. */
  bandCover: readonly Seg[];
  /** Lalu terangkat keluar ke atas, menyingkap layar aplikasi (biru lebih dulu). */
  bandLift: readonly Seg[];
  bandEase: Bezier;
}

const DONE: Seg = [-10, 0.001];

export const FIRST_TIMINGS: SplashTimings = {
  variant: 'first',
  total: 8.55,
  settled: 6.9,
  // Garis panduan blueprint disembunyikan dulu (permintaan pemilik); animasinya tetap ada di kode.
  showGuides: false,
  heroLiftFrom: 46.08,
  heroLift: [4.75, 0.95],
  heroFade: DONE,
  guideV: [0.05, 1.3],
  guideH: [0.2, 1.15],
  corner: [0.35, 0.95],
  squircle: [0.55, 1.2],
  shadow: [1.35, 1.1],
  blueSweep: [1.45, 1.25],
  ruler: [2.05, 0.95],
  ticks: [
    [2.5, 0.42],
    [2.62, 0.42],
    [2.74, 0.42],
    [2.86, 0.42],
  ],
  chevDraw: [2.7, 1.05],
  chevSweep: [3.3, 0.9],
  dot: [3.85, 1.1],
  rings: [
    [4.38, 1.1],
    [4.62, 1.1],
  ],
  ringEndScale: 3.1,
  letters: [
    [4.95, 0.9],
    [5.06, 0.9],
    [5.17, 0.9],
    [5.28, 0.9],
    [5.39, 0.9],
  ],
  letterEase: EASE_EXPO,
  pill: [5.58, 0.95],
  pillText: [5.88, 0.5],
  tag: [5.85, 0.9],
  bandCover: [
    [6.95, 0.65],
    [7.1, 0.65],
  ],
  bandLift: [
    [7.95, 0.6],
    [7.8, 0.6],
  ],
  bandEase: EASE_SHUTTER_FIRST,
};

export const LAUNCH_TIMINGS: SplashTimings = {
  variant: 'launch',
  total: 2.95,
  settled: 1.9,
  showGuides: false,
  heroLiftFrom: 219.6,
  heroLift: [0.3, 0.75],
  heroFade: [0.1, 0.55],
  guideV: DONE,
  guideH: DONE,
  corner: DONE,
  squircle: DONE,
  shadow: DONE,
  blueSweep: DONE,
  ruler: DONE,
  ticks: [DONE, DONE, DONE, DONE],
  chevDraw: DONE,
  chevSweep: DONE,
  dot: [0.1, 0.45],
  rings: [[0.1, 0.8], [-10, 0.001]],
  ringEndScale: 3,
  letters: [
    [0.55, 0.55],
    [0.61, 0.55],
    [0.66, 0.55],
    [0.72, 0.55],
    [0.77, 0.55],
  ],
  letterEase: EASE_SOFT,
  pill: [0.88, 0.55],
  pillText: [1.05, 0.3],
  tag: [1.08, 0.55],
  bandCover: [
    [1.95, 0.4],
    [2.03, 0.4],
  ],
  bandLift: [
    [2.55, 0.4],
    [2.45, 0.4],
  ],
  bandEase: EASE_SHUTTER_LAUNCH,
};

export function splashVariantFor(onboardingPending: boolean): SplashTimings['variant'] {
  return onboardingPending ? 'first' : 'launch';
}

export function timingsFor(variant: SplashTimings['variant']): SplashTimings {
  return variant === 'first' ? FIRST_TIMINGS : LAUNCH_TIMINGS;
}
