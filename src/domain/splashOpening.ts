/**
 * Splash buka pertama, sebelum isi data diri: Kayo melompat, jatuh terbalik, pusing, menyapa,
 * lalu jadi kata KAWAL yang naik menjadi judul layar isian.
 */
import { FLOOR_Y, KAYO_IDLE, clamp01, coinPose, ring, smooth, type DustBurst, type KayoPose, type LeapTimes } from './kayo.ts';
import { mix } from './splashTimeline.ts';

export const OPENING = {
  crash: 1.72,
  up: 2.2,
  shake: 3.1,
  hop: 3.72,
  hello: 4.08,
  duty: 5.5,
  quiet: 7.2,
  k: 7.4,
  reveal: 9.45,
  lift: 9.63,
  liftTime: 0.6,
  darkUntil: 9.95,
  total: 10.35,
} as const;
export const OPENING_LEAP: LeapTimes = { leap: 8.03, edge: 8.3, land: 8.6 };

/** [lepas landas, mendarat, x, skala, tinggi lompatan, sudut awal, sudut akhir] */
const JUMPS = [
  [0.08, 0.5, 80, 1.05, 62, 0, 0],
  [0.6, 1, 160, 1.1, 70, 0, 0],
  [1.14, OPENING.crash, 205, 1.3, 265, 0, 180],
  [1.88, OPENING.up, 195, 1.3, 46, 180, 360],
] as const;

export const OPENING_DUST: readonly DustBurst[] = [
  { at: 0.5, x: 80, count: 6, reach: 18, tone: 'soft' },
  { at: 1, x: 160, count: 6, reach: 18, tone: 'soft' },
  { at: OPENING.crash, x: 205, count: 14, reach: 150, tone: 'hard' },
  { at: OPENING.up, x: 195, count: 8, reach: 40, tone: 'hard' },
];

export function openingKayo(t: number): KayoPose {
  'worklet';
  const F = OPENING;
  const L = OPENING_LEAP;
  if (t >= L.leap) return coinPose(t, L);
  let x = -70;
  let y: number = FLOOR_Y;
  let s = 1.05;
  let sx = 1;
  let sy = 1;
  let a = 0;
  let lx = 0.8;
  let ly = 0;
  let open = 1;
  let ears = 0;
  let happy = 0;
  let worry = 0;
  let dizzy = 0;
  for (const [t0, t1, X, S, height, A0, A1] of JUMPS) {
    const big = height > 200;
    if (t < t0) {
      const c = smooth((t - t0 + 0.13) / 0.11);
      sy -= (big ? 0.28 : 0.16) * c;
      sx += (big ? 0.2 : 0.11) * c;
      break;
    }
    const p = (t - t0) / (t1 - t0);
    if (p < 1) {
      const dir = Math.sign(X - x) || 1;
      const v = Math.abs(1 - 2 * p);
      x = mix(x, X, p);
      y -= height * 4 * p * (1 - p);
      s = mix(s, S, smooth(p));
      a = A1 ? mix(A0, A1, A0 ? smooth(p) : p * p) : dir * 11 * Math.sin(p * Math.PI * 2);
      sy = 1 + 0.13 * v;
      sx = 1 - 0.09 * v;
      happy = A1 || p > 0.85 ? 0 : 1;
      ears = (p - 0.5) * 1.3;
      if (big) {
        // Senang di awal lompatan, baru sadar mau jatuh di puncaknya.
        happy = p < 0.42 ? 1 : 0;
        worry = smooth((p - 0.42) / 0.15);
        ly = p > 0.42 ? -0.8 : 0;
        lx = 0;
      }
      break;
    }
    x = X;
    s = S;
    a = A1 % 360;
    const q = ring(t - t1 + 0.05, 18, 7);
    const k = big ? 1.75 : 1;
    sy = 1 - 0.25 * q * k;
    sx = 1 + 0.2 * q * k;
    ears = -1.2 * q;
  }
  if (t > F.crash) {
    dizzy = 1 - smooth((t - F.shake - 0.22) / 0.08);
    lx = 0;
    ly = 0;
    worry = 0;
    happy = 0;
  }
  if (t > F.up && t < F.shake + 0.4) {
    // Oleng.
    const u = t - F.up;
    const g = smooth(u / 0.3) * (1 - smooth((t - F.shake + 0.1) / 0.12));
    a += 9 * g * Math.sin(u * 6.4);
    x += 9 * g * Math.sin(u * 6.4 - 0.6);
    sy -= 0.05 * g * (1 + Math.sin(u * 12.8));
    sx += 0.03 * g * (1 + Math.sin(u * 12.8));
    ears = 0.7 * g * Math.sin(u * 6.4 - 1.2);
  }
  const shake = clamp01((t - F.shake) / 0.36);
  if (shake > 0 && shake < 1) {
    const g = Math.sin(shake * Math.PI);
    x += 9 * g * Math.sin(shake * 30);
    a += 5 * g * Math.sin(shake * 30);
    ears = g * Math.sin(shake * 30 - 1);
  }
  if (t > F.shake + 0.3) open = t < F.shake + 0.4 || (t > F.shake + 0.5 && t < F.shake + 0.56) ? 0.1 : 1;
  if (t > F.hop - 0.14 && t < F.k - 0.08) {
    // Menyapa: melompat senang, gantungan melambai, badan ikut bergerak saat bicara.
    const crouch = smooth((t - F.hop + 0.14) / 0.12) * (t < F.hop ? 1 : 0);
    sy -= 0.18 * crouch;
    sx += 0.11 * crouch;
    const j = clamp01((t - F.hop) / 0.4);
    if (j > 0 && j < 1) {
      y -= 46 * 4 * j * (1 - j);
      sy += 0.1 * Math.abs(1 - 2 * j);
      ears += (j - 0.5) * 1.3;
    }
    const land = ring(t - F.hop - 0.36, 19, 8);
    sy -= 0.2 * land;
    sx += 0.15 * land;
    happy = t > F.hop && t < F.hello + 0.75 ? 1 : 0;
    const wave = smooth((t - F.hello) / 0.2) * (1 - smooth((t - F.duty + 0.15) / 0.15));
    const proud = smooth((t - F.duty - 0.05) / 0.2) * (1 - smooth((t - F.quiet + 0.1) / 0.2));
    a += 6 * wave * Math.sin((t - F.hello) * 7.5);
    ears += 0.75 * wave * Math.sin((t - F.hello) * 15);
    const talk = (t > F.hello && t < F.hello + 0.8) || (t > F.duty + 0.05 && t < F.duty + 1.05) ? 1 : 0;
    sy += 0.035 * talk * Math.sin(t * 27);
    sx -= 0.022 * talk * Math.sin(t * 27);
    lx = 0;
    ly = -0.35 * proud;
    y -= 5 * proud;
    sy += 0.045 * proud;
    sx -= 0.02 * proud;
    if (t > F.duty - 0.12 && t < F.duty - 0.02) open = 0.1;
    if (t > F.duty + 1.05) happy = 1 - smooth((t - F.quiet + 0.05) / 0.1);
  }
  if (t > F.k - 0.08) open = mix(1, 0.5, smooth((t - F.k + 0.08) / 0.08));
  const q = ring(t - F.k - 0.1, 17, 6);
  const crouch = smooth((t - L.leap + 0.2) / 0.18);
  return {
    x,
    y,
    scale: s,
    sx: sx - 0.07 * q + 0.14 * crouch,
    sy: sy + 0.1 * q - 0.24 * crouch,
    angle: a,
    lookX: lx,
    lookY: ly,
    open,
    ears,
    happy,
    worry,
    dizzy,
    spin: t * 9,
    k: clamp01((t - F.k) / 0.42),
    flat: smooth((t - L.leap + 0.45) / 0.3),
    turn: 1,
    visible: true,
  };
}

/** Guncangan layar saat jatuh dan bangun. */
export function openingShake(t: number): number {
  'worklet';
  return 14 * ring(t - OPENING.crash, 42, 9) + 4 * ring(t - OPENING.up, 40, 11);
}

/** Lantai turun begitu Kayo melompat jadi logo. */
export function openingSink(t: number): number {
  'worklet';
  return 300 * smooth((t - OPENING_LEAP.leap) / 0.6);
}

export const STAR_COUNT = 4;
export const STARS_FROM = OPENING.up - 0.1;
export const STARS_TO = OPENING.shake + 0.3;
/** Bintang pusing mengitari kepala: [x, y, skala, putar (radian), opacity, di belakang?]. */
export function starPose(index: number, t: number, kayoX: number): [number, number, number, number, number, boolean] {
  'worklet';
  const g = smooth((t - STARS_FROM) / 0.25) * (1 - smooth((t - OPENING.shake - 0.05) / 0.2));
  const fly = 60 * smooth((t - OPENING.shake - 0.02) / 0.25);
  const q = t * 4.6 + (index * Math.PI) / 2;
  const back = Math.sin(q) < 0;
  return [
    kayoX + Math.cos(q) * (76 + fly),
    FLOOR_Y - 164 + Math.sin(q) * 17 + Math.sin(t * 6) * 3 - fly * 0.4,
    (back ? 0.7 : 1) * (0.6 + 0.4 * g),
    t * 3 + index,
    g * (back ? 0.6 : 1),
    back,
  ];
}
