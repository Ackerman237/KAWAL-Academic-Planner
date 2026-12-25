/**
 * Cerita pembuka: Kayo tertimbun jadwal, meledakkannya jadi satu hari yang tertata, menuntaskannya
 * satu per satu, lalu jadi kata KAWAL. Tiap posisi adalah fungsi murni dari waktu (detik).
 */
import {
  FLOOR_Y, KAYO_IDLE, clamp01, coinPose, easeOut, overshoot, ring, smooth, springUp,
  type DustBurst, type KayoPose, type LeapTimes,
} from './kayo.ts';
import { mix } from './splashTimeline.ts';

// ---------------------------------------------------------------------------
// Waktu

/** Saat tiap jadwal jatuh, menurut urutan jatuhnya. */
export const LANDS = [2.5, 2.86, 3.2, 3.5, 3.86] as const;
export const CLAMOR = 4.9;
export const BURST = 7.4;
/** Saat tiap baris hari terisi, dan saat Kayo menuntaskannya. */
export const ARRIVE = [9.3, 9.54, 9.78, 10.02, 10.26] as const;
export const HOPS = [10.95, 11.7, 12.35, 12.9, 13.35] as const;
export const BIG_LAND = 14.35;
export const SUCK = 14.72;
export const FULL = 15.75;
export const TO_K = 16.85;
export const STORY_LEAP: LeapTimes = { leap: 17.95, edge: 18.22, land: 18.52 };
export const TAGLINE_AT = 19.15;
export const BUTTON_AT = 19.5;
/** Kayo naik ke atas tombol. */
export const PEEK_AT = 20.15;
/** Sesudah ini Kayo menyapa berulang; polanya persis sama tiap `LOOP` detik. */
export const LOOP_FROM = 21.75;
export const LOOP = 12;
/** Tampilan mode hemat gerak: Kayo di atas tombol, sedang menyapa. */
export const STORY_STILL = 23.9;
export const STORY_EXIT_MS = 620;

/** Awal tiap adegan, untuk ketukan maju dan mundur. */
export const SCENE_STARTS = [0, 4.7, BURST - 0.05, 10.75, 14.2, 17.75, PEEK_AT] as const;
export function sceneAt(t: number): number {
  let scene = 0;
  SCENE_STARTS.forEach((start, i) => {
    if (t >= start) scene = i;
  });
  return scene;
}

export const CAPTIONS = [
  { from: 0.8, to: 4.6 },
  { from: 4.8, to: 7.3 },
  { from: 7.75, to: 10.75 },
  { from: 10.95, to: 14.2 },
] as const;

// ---------------------------------------------------------------------------
// Jadwal

export type BlockKind = 'quiz' | 'practicum' | 'task' | 'meeting' | 'exam';
interface BlockSpec {
  kind: BlockKind;
  time: string;
  /** Giliran jatuh. */
  land: number;
  w: number;
  h: number;
  r: number;
  /** Di tumpukan. */
  x: number;
  y: number;
  a: number;
  /** Melayang sesudah meledak. */
  ox: number;
  oy: number;
  oa: number;
}
/** Urutannya = urutan jam dalam sehari. */
export const BLOCKS: readonly BlockSpec[] = [
  { kind: 'quiz', time: '07.30', land: 2, w: 132, h: 84, r: 34, x: 124, y: 509, a: 5, ox: 84, oy: 346, oa: -16 },
  { kind: 'practicum', time: '10.00', land: 1, w: 146, h: 90, r: 22, x: 312, y: 595, a: 3, ox: 300, oy: 572, oa: 14 },
  { kind: 'task', time: '13.00', land: 0, w: 142, h: 88, r: 22, x: 80, y: 596, a: -2, ox: 86, oy: 566, oa: -12 },
  { kind: 'meeting', time: '16.00', land: 3, w: 138, h: 84, r: 22, x: 272, y: 506, a: -6, ox: 302, oy: 338, oa: 12 },
  { kind: 'exam', time: '19.00', land: 4, w: 158, h: 92, r: 18, x: 198, y: 419, a: 3, ox: 196, oy: 232, oa: 5 },
];
/** Yang di bawah digambar dulu. */
export const BLOCK_ORDER = [2, 1, 0, 3, 4] as const;

export const ROW = { x: 236, w: 268, h: 64, r: 20, railX: 82, timeX: 43 } as const;
export function rowY(index: number): number {
  'worklet';
  return 270 + index * 82;
}

/** Giliran melompat berebut perhatian, makin cepat. */
const CLAMOR_ORDER = [4, 0, 3, 2, 1, 4, 3, 0, 4, 1, 2, 0, 3, 4];
/** [tinggi lompatan, pembesaran] */
export function clamorHop(index: number, t: number): [number, number] {
  'worklet';
  if (t <= CLAMOR || t >= BURST) return [0, 0];
  let up = 0;
  let grow = 0;
  let at = CLAMOR + 0.1;
  for (let k = 0; k < CLAMOR_ORDER.length; k++) {
    const p = (t - at) / 0.27;
    if (CLAMOR_ORDER[k] === index && p > 0 && p < 1) {
      up += 120 * p * (1 - p);
      grow += 0.1 * Math.sin(p * Math.PI);
    }
    at += mix(0.3, 0.17, k / 13);
  }
  return [up, grow];
}

export interface BlockPose {
  /** Titik tengah. */
  x: number;
  y: number;
  angle: number;
  w: number;
  h: number;
  /** 0 = kartu, 1 = baris hari. */
  row: number;
  sx: number;
  sy: number;
  visible: boolean;
}
const GONE: BlockPose = { x: 0, y: 0, angle: 0, w: 268, h: 64, row: 1, sx: 1, sy: 1, visible: false };

export function blockPose(i: number, t: number): BlockPose {
  'worklet';
  const b = BLOCKS[i]!;
  const land = LANDS[b.land]!;
  const swallow = (t - SUCK - (4 - i) * 0.17) / 0.46;
  if (t <= land - 0.6 || swallow >= 1) return GONE;
  const left = b.x < 195;
  let x = b.x;
  let y = b.y;
  let a = b.a;
  let w = b.w;
  let h = b.h;
  let row = 0;
  let sx = 1;
  let sy = 1;
  let sc = 1;
  if (t < BURST) {
    const s = t - land;
    if (s < 0) {
      y -= 2600 * s * s;
      a += (left ? -1 : 1) * 55 * s;
      sy = 1.06;
      sx = 0.96;
    } else {
      const p = s / 0.2;
      if (p < 1) y -= 60 * p * (1 - p);
      a += (left ? 1 : -1) * 7 * ring(s, 19, 7);
      const q = ring(s, 24, 10);
      sx = 1 + 0.13 * q;
      sy = 1 - 0.16 * q;
    }
    // Terhentak oleh jadwal yang jatuh sesudahnya.
    for (let k = b.land + 1; k < LANDS.length; k++) {
      const s2 = t - LANDS[k]!;
      if (s2 <= 0) break;
      y += 7 * ring(s2, 22, 9);
      a += (left ? -1 : 1) * 2.6 * ring(s2, 17, 7);
    }
    const g = smooth((t - CLAMOR) / 1.6);
    if (g > 0) {
      const hop = clamorHop(i, t);
      y -= hop[0] * (b.land < 2 ? 0.25 : 1);
      sc += hop[1];
      if (b.land === 4) y -= 0.7 * (clamorHop(0, t)[0] + clamorHop(3, t)[0]);
      // Seluruh tumpukan oleng.
      const sway = (2.6 * g * Math.sin(t * 7.5) * Math.PI) / 180;
      const dx = x - 195;
      const dy = y - FLOOR_Y;
      x = 195 + dx - dy * Math.sin(sway);
      y = FLOOR_Y + dy + dx * Math.sin(sway);
      a += 2.6 * g * Math.sin(t * 7.5) + 1.2 * g * Math.sin(t * 23 + i * 2);
    }
    y += 9 * smooth((t - BURST + 0.3) / 0.25);
  } else {
    const s = t - BURST;
    const e = 1 - Math.exp(-5.5 * s);
    const float = Math.max(0, s - 0.4);
    x = mix(b.x, b.ox, e) + 4 * Math.sin(float * 1.7 + i);
    y = mix(b.y + 9, b.oy, e) + 6 * Math.sin(float * 2 + i * 1.3);
    a = mix(b.a, b.oa, e) + 3 * Math.sin(float * 1.5 + i * 2);
    const q = (t - ARRIVE[i]! + 0.5) / 0.5;
    if (q > 0) {
      const p = smooth(q);
      const arc = Math.sin(p * Math.PI);
      x = mix(x, ROW.x, p) + arc * (x < 195 ? -26 : 26);
      y = mix(y, rowY(i), p) - arc * 18;
      a = mix(a, 0, overshoot(q));
      sc = 1 - 0.22 * arc;
      row = smooth((q - 0.25) / 0.75);
      w = mix(b.w, ROW.w, overshoot((q - 0.5) / 0.5));
      h = mix(b.h, ROW.h, row);
      const l = ring(t - ARRIVE[i]!, 20, 8);
      sx = 1 + 0.035 * l;
      sy = 1 - 0.1 * l;
    }
    const hopped = t - HOPS[i]!;
    if (hopped > 0) {
      y += 13 * ring(hopped, 17, 7);
      a += 3 * (i % 2 ? -0.2 : 1) * ring(hopped, 17, 7);
    }
    const big = t - BIG_LAND;
    if (big > 0) {
      y -= 20 * Math.sin(clamp01(big / 0.36) * Math.PI);
      a += (i % 2 ? -3 : 3) * ring(big, 14, 4);
      if (swallow > 0) {
        const p = Math.pow(clamp01(swallow), 1.7);
        const arc = Math.sin(clamp01(swallow) * Math.PI);
        x = mix(x, 195, smooth(swallow * 1.2));
        y = mix(y, FLOOR_Y - 110, p) - 70 * arc;
        sc = mix(1, 0.62, p) * mix(1, 0.7, smooth(swallow * 1.3));
        a += (i % 2 ? 10 : -10) * arc;
      }
    }
  }
  return { x, y, angle: a, w, h, row, sx: sx * sc, sy: sy * sc, visible: true };
}

// ---------------------------------------------------------------------------
// Kayo

/** [lepas landas, mendarat, x, y, skala, tinggi lompatan] */
const JUMPS = [
  [0.2, 0.68, 72, FLOOR_Y, 0.95, 54],
  [0.82, 1.22, 138, FLOOR_Y, 0.95, 44],
  [1.36, 1.74, 195, FLOOR_Y, 0.95, 38],
  [9.42, 10, 316, 238, 0.6, 70],
  [10.62, HOPS[0], 316, 238, 0.6, 20],
  [11.28, HOPS[1], 282, 320, 0.6, 46],
  [11.98, HOPS[2], 318, 402, 0.6, 44],
  [12.6, HOPS[3], 282, 484, 0.6, 42],
  [13.1, HOPS[4], 316, 566, 0.6, 38],
  [13.72, BIG_LAND, 195, FLOOR_Y, 1.3, 190],
] as const;
const GLANCE = [0, -1, 1, -1, 1, 0, -1, 1, 0];
/** Napas di atas tombol, bulat dalam satu putaran `LOOP`. */
const BREATH = (Math.PI * 2 * 5) / LOOP;

/** Kayo di atas tombol: mengintip, berkedip, melirik, lalu melompat dan menyapa. */
function peekPose(t: number): KayoPose {
  'worklet';
  const u = t - PEEK_AT;
  const rise = u / 0.55;
  const idle = Math.max(0, u - 1.6);
  const c = (idle + 2.3) % 6;
  const j = clamp01((c - 3.1) / 0.42);
  const land = u < 1.6 ? 0 : ring(c - 3.52, 20, 8);
  const breath = Math.sin(u * BREATH);
  const looking = u >= 1.25 && c > 1 && c < 2.7;
  return {
    ...KAYO_IDLE,
    x: 195,
    y: 775 - 88 * springUp(rise) - 88 * j * (1 - j),
    scale: 0.68,
    sx: 1 + 0.13 * land + 0.02 * breath,
    sy: 1 - 0.16 * land - 0.02 * breath + 0.12 * Math.sin(clamp01(rise) * Math.PI),
    angle: 4 * Math.sin(j * Math.PI * 2),
    lookX: !looking ? 0 : c < 1.9 ? -0.8 : 0.8,
    lookY: u < 0.45 ? -0.2 : u < 1.25 ? -1 : looking ? -0.3 : 0.1,
    open: (u > 1.3 && u < 1.4) || (idle > 0 && c > 0.6 && c < 0.7) ? 0.1 : 1,
    ears: 0.9 * land + (j > 0 && j < 1 ? j - 0.5 : 0),
    happy: idle > 0 && j > 0 && c < 5.25 ? 1 : 0,
  };
}

/** Balon sapaan di atas tombol, bergantian; keduanya berulang tiap `LOOP` detik. */
export const GREETINGS = [
  { from: 22.95, to: 24.6 },
  { from: 28.95, to: 30.6 },
] as const;

export function storyKayo(t: number): KayoPose {
  'worklet';
  if (t >= PEEK_AT) return peekPose(t);
  if (t >= STORY_LEAP.leap) return coinPose(t, STORY_LEAP);
  let x = -70;
  let y: number = FLOOR_Y;
  let s = 0.95;
  let sx = 1;
  let sy = 1;
  let a = 0;
  let lx = 0.8;
  let ly = 0;
  let open = 1;
  let ears = 0;
  let happy = 0;
  let worry = 0;
  for (let n = 0; n < JUMPS.length; n++) {
    const [t0, t1, X, Y, S, height] = JUMPS[n]!;
    if (n === 3 && t >= BURST) {
      // Berangkat dari udara, tempat ledakan melontarkannya.
      y = FLOOR_Y - 168;
      s = 1.12;
    }
    if (t < t0) {
      const c = smooth((t - t0 + 0.16) / 0.14) * (n === 3 ? 0.5 : 1);
      sy -= 0.2 * c;
      sx += 0.14 * c;
      break;
    }
    const p = (t - t0) / (t1 - t0);
    if (p < 1) {
      const dir = Math.sign(X - x) || 1;
      const v = Math.abs(1 - 2 * p);
      a = height > 100 ? -360 * smooth(p) : dir * 11 * Math.sin(p * Math.PI * 2);
      x = mix(x, X, p);
      y = mix(y, Y, p) - height * 4 * p * (1 - p);
      s = mix(s, S, smooth(p));
      sy = 1 + 0.12 * v;
      sx = 1 - 0.09 * v;
      lx = dir * 0.8;
      ly = p < 0.4 ? -0.6 : 0.7;
      ears = (p - 0.5) * 1.2;
      break;
    }
    x = X;
    y = Y;
    s = S;
    const q = ring(t - t1 + 0.06, 19, 8);
    const k = height > 100 ? 1.5 : height > 50 ? 1 : 0.8;
    sy = 1 - 0.24 * q * k;
    sx = 1 + 0.17 * q * k;
    ears = -1.2 * q;
    a = 0;
    if (n >= 4 && n <= 8) {
      // Ikut turun bersama baris yang diinjaknya.
      y += 13 * ring(t - t1, 17, 7);
      a = 3 * (n % 2 ? -0.2 : 1) * ring(t - t1, 17, 7);
    }
    lx = n < 3 ? 0.9 : 0;
    ly = n < 3 ? 0 : 0.5;
  }
  if (t > 1.74 && t < BURST) {
    // Menengok, sadar ada bayangan, lalu tertimbun.
    lx = t < 1.95 ? 0.9 : mix(0.9, 0, smooth((t - 1.95) / 0.12));
    ly = t < 1.95 ? 0 : -smooth((t - 2) / 0.12);
    open = 1 + 0.25 * smooth((t - 2.05) / 0.1);
    worry = smooth((t - 2.3) / 0.25);
    for (const at of LANDS) {
      const r = ring(t - at, 20, 8);
      sy -= 0.1 * r;
      sx += 0.06 * r;
      if (Math.abs(t - at) < 0.09) open = 0.15;
    }
    const c = smooth((t - 3.1) / 0.3);
    const c2 = smooth((t - BURST + 0.38) / 0.3);
    sy -= 0.13 * c + 0.2 * c2;
    sx += 0.03 * c + 0.1 * c2;
    if (t > 4.1) {
      ly = -0.1;
      open = (t - 4.1) % 1.3 < 0.1 ? 0.1 : 1;
      lx = GLANCE[Math.floor((t - 4.1) / 0.38) % 9]!;
      if (t > 6.7) {
        open = 0.42;
        lx = 0;
        ly = 0.2;
      }
    }
  }
  if (t >= BURST && t < 9.28) {
    const u = t - BURST;
    const e = 1 - Math.exp(-6 * u);
    const stretch = Math.exp(-7 * u);
    x = 195;
    y = FLOOR_Y - 168 * e + 5 * Math.sin(Math.max(0, u - 0.4) * 2.4);
    s = mix(0.95, 1.12, e);
    a = 360 * easeOut(u / 0.75);
    sy = 1 + 0.3 * stretch;
    sx = 1 - 0.18 * stretch;
    open = u < 0.7 ? 1.2 : u > 0.86 && u < 0.96 ? 0.1 : 1;
    lx = 0;
    ly = 0;
    ears = -stretch * 1.5;
    if (u > 1) {
      // Menunjuk tiap jadwal dengan matanya.
      const i = Math.max(0, Math.min(4, Math.floor((u - 1.05) / 0.18)));
      lx = u < 2.3 ? (BLOCKS[i]!.ox < 195 ? -0.9 : 0.9) : 0;
      ly = u < 2.3 ? mix(-0.9, 0.8, i / 4) : -0.7;
    }
  }
  if (t > 10 && t < 10.46) {
    lx = -0.8;
    ly = mix(0.2, 1, (t - 10) / 0.4);
  }
  for (const at of HOPS) happy = Math.max(happy, smooth((t - at + 0.06) / 0.07) * (1 - smooth((t - at - 0.3) / 0.08)));
  if (t > BIG_LAND) {
    // Menelan semua jadwal, kenyang, lalu matanya jadi K.
    lx = 0;
    ly = -1;
    open = 1.15;
    for (let k = 0; k < 5; k++) {
      const r = ring(t - SUCK - k * 0.17 - 0.44, 24, 9);
      sy -= 0.12 * r;
      sx += 0.11 * r;
      ears += 0.8 * r;
    }
    if (t > FULL - 0.05) {
      const u = t - FULL;
      ly = mix(-1, 0, smooth(u / 0.15));
      open = 1;
      happy = smooth((u - 0.12) / 0.08) * (1 - smooth((u - 0.8) / 0.08));
      const j = clamp01((u - 0.12) / 0.34);
      const j2 = clamp01((u - 0.46) / 0.3);
      y -= 136 * j * (1 - j) + 64 * j2 * (1 - j2);
      ears += Math.sin(u * 22) * 0.5 * happy;
      const l = ring(u - 0.46, 24, 10);
      const r = ring(u, 13, 5);
      sy -= 0.14 * l + 0.06 * r;
      sx += 0.1 * l + 0.06 * r;
    }
    if (t > TO_K - 0.1) open = mix(1, 0.5, smooth((t - TO_K + 0.1) / 0.1));
    const r = ring(t - TO_K - 0.1, 17, 6);
    sy += 0.1 * r;
    sx -= 0.07 * r;
  }
  const crouch = smooth((t - STORY_LEAP.leap + 0.24) / 0.2);
  return {
    x,
    y,
    scale: s,
    sx: sx + 0.12 * crouch,
    sy: sy - 0.2 * crouch,
    angle: a,
    lookX: lx,
    lookY: ly,
    open,
    ears,
    happy,
    worry,
    dizzy: 0,
    spin: 0,
    k: clamp01((t - TO_K) / 0.42),
    flat: smooth((t - 17.45) / 0.3),
    turn: 1,
    visible: true,
  };
}

// ---------------------------------------------------------------------------
// Panggung

/** Zoom kamera sudah kembali ke 1; kata KAWAL dan tagline baru sejajar sesudah ini. */
export const CAMERA_REST = STORY_LEAP.leap + 0.32;
/** [geser Y, zoom, geser ke bawah saat zoom] */
export function storyCamera(t: number): [number, number, number] {
  'worklet';
  let shake = 9 * ring(t - BURST, 44, 8) + 8 * ring(t - BIG_LAND, 40, 9);
  for (let i = 0; i < LANDS.length; i++) shake += (3 + i) * ring(t - LANDS[i]!, 42, 11);
  const kick = t > BURST ? 0.07 * Math.exp(-5 * (t - BURST)) : 0;
  const close = 0.3 * smooth((t - FULL - 0.05) / 0.9) * (1 - smooth((t - STORY_LEAP.leap + 0.08) / 0.4));
  return [shake, 1 + kick + close, 60 * close];
}
export function storySink(t: number): number {
  'worklet';
  return 300 * smooth((t - STORY_LEAP.leap) / 0.6);
}

/** Jam besar di belakang: panik, berhenti, lalu mengikuti rencana. Derajat jarum panjang. */
export function clockAngle(t: number): number {
  'worklet';
  if (t <= BURST) {
    const f = clamp01((t - CLAMOR) / (BURST - CLAMOR));
    return t * 22 + f * f * 1500;
  }
  let a = BURST * 22 + 1500 + 70 * (1 - Math.exp(-9 * (t - BURST))) - 30 * ring(t - BURST, 16, 4);
  for (const at of HOPS) a += 290 * springUp((t - at) / 0.5);
  return a;
}
export const CLOCK_GONE = 14.5;
/** [skala, opacity] */
export function clockShow(t: number): [number, number] {
  'worklet';
  const show = easeOut((t - 0.1) / 0.7) * (1 - smooth((t - 14) / 0.5));
  return [mix(0.8, 1, show), show * mix(1, 0.5, smooth((t - 9) / 0.6))];
}

export const RAIL_GONE = BIG_LAND + 0.25;
/** [opacity rel, panjang rel, panjang yang sudah tuntas], panjang 0..1. */
export function railPose(t: number): [number, number, number] {
  'worklet';
  if (t < ARRIVE[0] - 0.3) return [0, 0, 0];
  let done = 0;
  for (let i = 1; i < 5; i++) done += 0.25 * smooth((t - HOPS[i]! + 0.3) / 0.4);
  return [1 - smooth((t - BIG_LAND) / 0.25), easeOut(t - ARRIVE[0] + 0.3), t > HOPS[0] ? done : 0];
}

export const STORY_DUST: readonly DustBurst[] = [
  { at: 0.68, x: 72, count: 6, reach: 16, tone: 'soft' },
  { at: 1.22, x: 138, count: 6, reach: 16, tone: 'soft' },
  { at: 1.74, x: 195, count: 6, reach: 16, tone: 'soft' },
  { at: LANDS[0], x: 80, count: 10, reach: 60, tone: 'hard' },
  { at: LANDS[1], x: 312, count: 10, reach: 60, tone: 'hard' },
  { at: LANDS[4], x: 195, count: 12, reach: 170, tone: 'hard' },
  { at: BURST, x: 195, count: 14, reach: 170, tone: 'spark' },
  { at: BIG_LAND, x: 195, count: 14, reach: 110, tone: 'hard' },
];

export const CONFETTI_COUNT = 26;
export const CONFETTI_FROM = FULL + 0.12;
export const CONFETTI_TIME = 1.65;
/** [x, y, putar (radian), skala Y, opacity] */
export function confettiPose(i: number, t: number): [number, number, number, number, number] {
  'worklet';
  const u = t - CONFETTI_FROM - (i % 3) * 0.03;
  if (u <= 0) return [195, 500, 0, 1, 0];
  const angle = ((-145 + ((i * 47) % 110)) * Math.PI) / 180;
  const speed = 430 + ((i * 89) % 230);
  const drag = 1 - Math.exp(-2.4 * u);
  return [
    195 + (Math.cos(angle) * speed * drag) / 2.1 + 8 * Math.sin(u * 6 + i),
    500 + (Math.sin(angle) * speed * drag) / 1.5 + 150 * u * u,
    i + u * (i % 2 ? 5 : -5),
    Math.cos(u * 9 + i),
    1 - smooth((u - 1) / 0.55),
  ];
}

/** Susunan teks dan tombol, satuan bingkai. */
export const STORY_LAYOUT = {
  captionTop: 98,
  taglineTop: 452,
  button: { centerY: 712, width: 176, height: 50, shade: 4 },
  /** Kaki Kayo terpotong tepat di belakang tepi atas tombol. */
  peekClip: 700,
  replayGap: 22,
  /** Tepi bergelombang halaman saat keluar. */
  exitWave: { reach: 42, width: 7 },
} as const;
