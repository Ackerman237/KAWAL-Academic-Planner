/**
 * Kayo, maskot KAWAL: kartu kalender logo yang hidup. Berkas ini berisi sikap badannya dan
 * bentuk matanya; geraknya per adegan ada di `splashOpening.ts` dan `splashStory.ts`.
 * Semua angka dalam satuan bingkai 390 x 844, acuannya `design-refs/kayo/contoh.html`.
 */
import { mix } from './splashTimeline.ts';

export function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smooth(v: number): number {
  'worklet';
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
}

export function easeOut(v: number): number {
  'worklet';
  return 1 - Math.pow(1 - clamp01(v), 3);
}

/** Getaran yang mereda, `since` detik sesudah hentakan. */
export function ring(since: number, speed: number, damping: number): number {
  'worklet';
  return since <= 0 ? 0 : Math.exp(-damping * since) * Math.sin(speed * since);
}

/** Tumbuh membal dari 0 ke 1. */
export function springUp(x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6 * x) * Math.cos(8 * x) * (1 - x * x * x);
}

/** Sedikit lewat dari 1, lalu kembali. */
export function overshoot(v: number): number {
  'worklet';
  const x = clamp01(v) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
}

export const FLOOR_Y = 640;
/** Badan Kayo sama dengan logo: 104 x 118, telapaknya di tengah bawah. */
export const KAYO_BODY = { w: 104, h: 118, shade: 8 } as const;

export interface KayoPose {
  /** Telapak kaki. */
  x: number;
  y: number;
  scale: number;
  /** Penyet dan melar. */
  sx: number;
  sy: number;
  /** Miring, derajat. */
  angle: number;
  /** Arah pandang, -1..1. */
  lookX: number;
  lookY: number;
  /** Bukaan mata; 1 = biasa. */
  open: number;
  /** Goyang gantungan. */
  ears: number;
  happy: number;
  worry: number;
  dizzy: number;
  spin: number;
  /** Mata jadi huruf K, 0..1. */
  k: number;
  /** Badan jadi keping logo yang rata, 0..1. */
  flat: number;
  /** Lebar keping saat berputar, 0..1. */
  turn: number;
  visible: boolean;
}

export const KAYO_IDLE: KayoPose = {
  x: 0, y: 0, scale: 1, sx: 1, sy: 1, angle: 0, lookX: 0, lookY: 0, open: 1, ears: 0,
  happy: 0, worry: 0, dizzy: 0, spin: 0, k: 0, flat: 0, turn: 1, visible: true,
};

/** Bayangan Kayo di lantai: [x, setengah lebar, opacity]; mengecil saat ia melompat tinggi. */
export function kayoShadow(p: KayoPose): [number, number, number] {
  'worklet';
  const high = clamp01((FLOOR_Y - p.y) / 330);
  return [p.x, 54 * p.scale * Math.max(0.4, 1 - high), 0.55 * (1 - high)];
}

/** Kotak gambar mata di dalam badan. */
export const EYES_BOX = { x: 12, y: 30, w: 80, h: 72 } as const;

/** Goresan mata: [path, tebal]. Dua mata tegak yang bisa jadi senyum, pusing, atau huruf K. */
export function kayoEyes(p: KayoPose): [string, number] {
  'worklet';
  if (p.dizzy > 0.5 && p.k <= 0) {
    let d = '';
    for (let e = 0; e < 2; e++) {
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * Math.PI * 4.4 + p.spin;
        const r = 1 + (12 * i) / 26;
        d += `${i ? 'L' : 'M'}${((e ? 71 : 33) + Math.cos(a) * r).toFixed(1)} ${(63 + Math.sin(a) * r).toFixed(1)}`;
      }
    }
    return [d, 4.2];
  }
  const still = 1 - smooth(p.k);
  const dx = p.lookX * 11 * still;
  const dy = p.lookY * 11 * still;
  if (p.happy > 0.5 && p.k <= 0) {
    let d = '';
    for (let e = 0; e < 2; e++) {
      const x = (e ? 68 : 36) + dx;
      const y = 68 + dy * 0.5;
      d += `M${(x - 9).toFixed(1)} ${y.toFixed(1)}Q${x.toFixed(1)} ${(y - 20 * p.happy).toFixed(1)} ${(x + 9).toFixed(1)} ${y.toFixed(1)}`;
    }
    return [d, 7];
  }
  const q = p.k <= 0 ? 0 : overshoot(p.k);
  const v = 6.5 * p.open * (1 - smooth(p.k * 2));
  const w = p.worry * 3.6 * (1 - clamp01(p.k * 3));
  const line = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, ex: number, ey: number) => {
    'worklet';
    return (
      `M${mix(ax + dx, cx, q).toFixed(1)} ${mix(ay + dy, cy, q).toFixed(1)}` +
      `L${mix(bx + dx, ex, q).toFixed(1)} ${mix(by + dy, ey, q).toFixed(1)}`
    );
  };
  return [
    // Mata kiri jadi tiang K; mata kanan membelah jadi lengan dan kaki.
    line(37 + w, 64 - v, 37 - w, 64 + v, 37, 43.7, 37, 88.3) +
      line(67 + w, 64 + v, 67 - w, 64 - v, 45, 66.5, 66.8, 43.2) +
      line(67 - w, 64 - v, 67 + w, 64 + v, 46, 65, 67, 88.8),
    mix(12.5 * Math.min(1, 0.45 + p.open * 0.55), 15.7, clamp01(q)),
  ];
}

// ---------------------------------------------------------------------------
// Keping logo yang melompat dan mendarat sebagai kata KAWAL

/** Satuan font ke satuan bingkai, dan garis dasar kata. */
export const KAYO_WORD = { em: 0.0715, base: 432, kCenter: 306, width: 3469, cap: 720 } as const;

export interface LeapTimes {
  leap: number;
  edge: number;
  land: number;
}

/** Titik tengah keping pada lompatannya. */
function coinCenter(t: number, c: LeapTimes): [number, number] {
  'worklet';
  const { em, base, kCenter, width, cap } = KAYO_WORD;
  const p = clamp01((t - c.leap) / (c.land - c.leap));
  const kx = 195 - (width * em) / 2 + kCenter * em;
  return [
    mix(195, kx, smooth(p)),
    mix(FLOOR_Y - 77, base - (cap * em) / 2, smooth(p)) - 380 * p * (1 - p),
  ];
}

/** Sisi depan keping, sampai tepat menyamping. */
export function coinPose(t: number, c: LeapTimes): KayoPose {
  'worklet';
  const f = clamp01((t - c.leap) / (c.edge - c.leap));
  const at = coinCenter(t, c);
  const scale = mix(1.3, 0.62, smooth(f));
  return {
    ...KAYO_IDLE,
    x: at[0],
    y: at[1] + 59 * scale,
    scale,
    angle: -10 * f,
    ears: -f,
    k: 1,
    flat: 1,
    turn: Math.max(0.07, Math.cos((f * Math.PI) / 2)),
    visible: t < c.edge,
  };
}

/** Huruf ke-0..4: [geser X, geser Y, putar, skala X, skala Y, opacity], tumpuan di kaki huruf. */
export function letterPose(index: number, t: number, c: LeapTimes): [number, number, number, number, number, number] {
  'worklet';
  if (index === 0) {
    if (t < c.edge) return [0, 0, 0, 1, 1, 0];
    const f = clamp01((t - c.edge) / (c.land - c.edge));
    const at = coinCenter(t, c);
    const { em, base, kCenter, width, cap } = KAYO_WORD;
    const q = ring(t - c.land, 20, 8);
    return [
      at[0] - (195 - (width * em) / 2 + kCenter * em),
      at[1] + (cap * em) / 2 - base,
      -10 * (1 - f),
      Math.max(0.07, Math.sin((f * Math.PI) / 2)) + 0.16 * q,
      mix(1.15, 1, f) - 0.28 * q,
      1,
    ];
  }
  const w = (t - c.land - 0.02 - index * 0.06) / 0.5;
  if (w <= 0) return [0, 0, 0, 1, 1, 0];
  const p = springUp(w);
  return [0, 46 * (1 - p), 0, 1, 0.4 + 0.6 * p + 0.12 * Math.sin(clamp01(w) * Math.PI), clamp01(w * 7)];
}

// ---------------------------------------------------------------------------
// Debu dan balon kata

/** Satu semburan debu. */
export interface DustBurst {
  at: number;
  x: number;
  count: number;
  /** Jauh lemparannya. */
  reach: number;
  tone: 'soft' | 'hard' | 'spark';
}
export const DUST_TIME = 0.6;

/** [x, y, skala, opacity] satu butir debu; jari-jari dasarnya `dustRadius`. */
export function dustPose(burst: DustBurst, grain: number, since: number): [number, number, number, number] {
  'worklet';
  const side = grain % 2 ? 1 : -1;
  const reach = (0.45 + 0.055 * ((grain * 37) % 10)) * burst.reach;
  const p = since / DUST_TIME;
  return [
    burst.x + side * (30 + reach * easeOut(since / 0.55)),
    FLOOR_Y - 3 - (8 + ((grain * 13) % 22)) * Math.sin(clamp01(p) * Math.PI),
    1 - 0.6 * p,
    (1 - p) * 0.8,
  ];
}
export function dustRadius(grain: number): number {
  return 2.5 + (grain % 3) * 1.3;
}

/** Balon kata: [skala, putar (radian)]; tumbuh dari ujung ekornya. */
export function bubblePose(t: number, from: number, to: number): [number, number] {
  'worklet';
  const q = springUp((t - from) / 0.5) * (1 - smooth((t - to) / 0.16));
  return [q, (1 - q) * 0.18];
}
