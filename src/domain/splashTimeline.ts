/**
 * Mesin garis waktu splash KAWAL. Murni matematika (tanpa React), dipakai di UI thread
 * Reanimated lewat direktif 'worklet' dan bisa diuji di Node.
 *
 * Animasi splash ditulis seperti @keyframes CSS di papan desain splash (design-refs/splash/):
 * tiap keyframe punya persen, nilai, dan kurva menuju keyframe berikutnya. Keyframe tanpa
 * kurva memakai kurva bawaan CSS `ease`, sama seperti perilaku browser di papan desain.
 */

export type Bezier = readonly [number, number, number, number];
/** [mulai detik, durasi detik] */
export type Seg = readonly [number, number];

export const EASE_LINEAR: Bezier = [0, 0, 1, 1];
/** Kurva bawaan CSS `ease`. */
export const EASE_CSS: Bezier = [0.25, 0.1, 0.25, 1];
/** CSS `ease-out`. */
export const EASE_OUT_CSS: Bezier = [0, 0, 0.58, 1];

/** Easing cubic-bezier seperti CSS. p dan hasil di rentang 0..1 (hasil boleh lewat 1 untuk kurva pantul). */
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

/** Titik kunci absolut: waktu (detik), nilai, dan kurva menuju titik berikutnya. */
export interface Key {
  t: number;
  v: readonly number[];
  e: Bezier;
}

/** Satu baris @keyframes: [persen 0..100, nilai, kurva opsional]. */
export type Frame = readonly [number, readonly number[], Bezier?];

/** Keyframe gaya CSS untuk animasi berdurasi `dur` detik yang mulai di detik `start`. */
export function track(start: number, dur: number, frames: readonly Frame[], ease: Bezier = EASE_CSS): Key[] {
  return frames.map(([pct, v, e]) => ({ t: start + (dur * pct) / 100, v, e: e ?? ease }));
}

/** Titik kunci dengan waktu absolut: [detik, nilai, kurva opsional]. */
export function points(frames: readonly Frame[], ease: Bezier = EASE_CSS): Key[] {
  return frames.map(([t, v, e]) => ({ t, v, e: e ?? ease }));
}

/**
 * Nilai track pada waktu t (detik). Sebelum titik pertama = nilai pertama, sesudah titik
 * terakhir = nilai terakhir (seperti animation-fill-mode: both).
 */
export function sample(t: number, keys: readonly Key[]): number[] {
  'worklet';
  const first = keys[0]!;
  if (t <= first.t) return first.v.slice();
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (t < b.t) {
      const span = b.t - a.t;
      const q = span <= 0 ? 1 : bezierEase((t - a.t) / span, a.e[0], a.e[1], a.e[2], a.e[3]);
      const out: number[] = [];
      for (let j = 0; j < a.v.length; j++) out.push(a.v[j]! + (b.v[j]! - a.v[j]!) * q);
      return out;
    }
  }
  return keys[keys.length - 1]!.v.slice();
}

/** Ukuran bingkai desain splash (papan 390x844). Layar diskalakan menurut lebarnya. */
export const SPLASH_FRAME = { w: 390, h: 844 } as const;

export type SplashVariant = 'first' | 'launch';

/** 'first' = cerita pertama kali buka (papan E), 'launch' = buka harian (papan G). */
export function splashVariantFor(onboardingPending: boolean): SplashVariant {
  return onboardingPending ? 'first' : 'launch';
}
