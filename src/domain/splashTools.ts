/**
 * Alat tulis di cerita pembuka. Pulpen: menggambar benang, menandai jam, mencentang.
 * Gunting: memotong tiga tali satu per satu. Penggaris: menyapu benang kusut sampai lurus,
 * lalu rebah jadi alas. Satuan bingkai 390 x 844; sudut dalam radian.
 */
import { CHECK } from './kMorph.ts';
import {
  CHECK_DRAW,
  CUTS,
  CUT_DROP,
  LINE_Y,
  ROPE_DRAW,
  SCENE_STARTS,
  SWEEP,
  TAG_X,
  TAPS,
  THREAD_DRAWN,
  THREAD_DRAWS,
  THREAD_TIME,
  alongOf,
  clamp01,
  onCard,
  ropePoint,
  smooth,
  springOut,
  sweepX,
} from './splashStory.ts';
import { mix, sample } from './splashTimeline.ts';

export interface ToolPose {
  x: number;
  y: number;
  angle: number;
  opacity: number;
}

const GONE: ToolPose = { x: -600, y: -600, angle: 0, opacity: 0 };
const TURN = Math.PI * 2;

/** Lompatan melengkung dari a ke b; `height` tinggi puncaknya. */
function leap(a: readonly [number, number], b: readonly [number, number], q: number, height: number): [number, number] {
  'worklet';
  const p = smooth(q);
  return [mix(a[0], b[0], p), mix(a[1], b[1], p) - height * 4 * p * (1 - p)];
}

// ---------------------------------------------------------------------------
// Pulpen; x, y adalah ujung penanya

const PEN_TILT = -0.85;
const DRAW_FROM = ROPE_DRAW[0]!.t;
const DRAW_TO = ROPE_DRAW[1]!.t;
const TAP_Y = LINE_Y - 4;

function drawTip(t: number): [number, number] {
  'worklet';
  // Ujung benang mulai dan berakhir di luar layar; pulpennya tetap kelihatan.
  return ropePoint(t, Math.max(0.09, Math.min(0.93, sample(t, ROPE_DRAW)[0]!)));
}

function checkTip(t: number): [number, number] {
  'worklet';
  const p = sample(t, CHECK_DRAW);
  const from = p[0]! < 1 ? CHECK.start : CHECK.corner;
  const to = p[0]! < 1 ? CHECK.corner : CHECK.end;
  const q = p[0]! < 1 ? p[0]! : p[1]!;
  return onCard([mix(from[0], to[0], q), mix(from[1], to[1], q)]);
}

const CHECK_FROM = CHECK_DRAW[0]!.t;
const CHECK_TO = CHECK_DRAW[2]!.t;

export function penPose(t: number): ToolPose {
  'worklet';
  // 1. Meluncur masuk, menggambar benang, lalu terus keluar mengikuti goresannya.
  if (t < DRAW_TO + 0.75) {
    if (t < 0.1) return GONE;
    if (t < DRAW_FROM) {
      const q = (t - 0.1) / (DRAW_FROM - 0.1);
      const p = leap([-130, 560], drawTip(t), q, 40);
      return { x: p[0], y: p[1], angle: PEN_TILT + 0.55 * (1 - smooth(q)), opacity: 1 };
    }
    const tip = drawTip(t);
    if (t < DRAW_TO) {
      return { x: tip[0], y: tip[1], angle: PEN_TILT + 0.13 * Math.sin(t * 15), opacity: 1 };
    }
    const q = clamp01((t - DRAW_TO) / 0.75);
    return {
      x: tip[0] + 190 * q * q,
      y: tip[1] - 26 * smooth(q * 2) - 50 * q * q,
      angle: PEN_TILT + 0.3 * smooth(q),
      opacity: 1,
    };
  }

  // 2. Menggambar tali-tali panjang dari benang ke bawah.
  const start = THREAD_DRAWS[0]!.at;
  const done = THREAD_DRAWS[2]!.at + THREAD_TIME;
  if (t > start - 0.5 && t < done + 0.6) {
    let to: [number, number] = [460, 430];
    for (let i = 0; i < THREAD_DRAWS.length; i++) {
      const { tag, at } = THREAD_DRAWS[i]!;
      const x = TAG_X[tag]!;
      const y = ropePoint(t, alongOf(x))[1];
      if (t < at) {
        const gap = i === 0 ? 0.5 : at - THREAD_DRAWS[i - 1]!.at - THREAD_TIME;
        const p = leap(to, [x, y], (t - at + gap) / gap, 24);
        return { x: p[0], y: p[1], angle: PEN_TILT, opacity: 1 };
      }
      if (t < at + THREAD_TIME) {
        const q = (t - at) / THREAD_TIME;
        return { x, y: y + THREAD_DRAWN * smooth(q), angle: PEN_TILT + 0.22 * Math.sin(q * Math.PI), opacity: 1 };
      }
      to = [x, y + THREAD_DRAWN];
    }
    const q = (t - done) / 0.6;
    return { x: to[0] + 220 * q * q, y: to[1] + 50 * q, angle: PEN_TILT + 0.25 * smooth(q), opacity: 1 };
  }

  // 3. Melompat-lompat menandai tiap jam, mengangguk tiap mengetuk.
  let nod = 0;
  for (const tap of TAPS) if (t > tap - 0.08 && t < tap + 0.22) nod = 0.32 * Math.sin(((t - tap + 0.08) / 0.3) * Math.PI);
  const first = TAPS[0]!;
  const last = TAPS[3]!;
  if (t > first - 0.6 && t < last + 0.75) {
    if (t < first) {
      const q = (t - first + 0.6) / 0.6;
      const p = leap([-120, 210], [TAG_X[0], TAP_Y], q, 40);
      return { x: p[0], y: p[1], angle: PEN_TILT - 0.5 * (1 - smooth(q)) - nod, opacity: smooth(q * 4) };
    }
    for (let i = 0; i < 3; i++) {
      const from = TAPS[i]!;
      const to = TAPS[i + 1]!;
      if (t >= to) continue;
      // Menekan sebentar sebelum melompat ke jam berikutnya.
      const q = clamp01((t - from - 0.1) / (to - from - 0.1));
      const p = leap([TAG_X[i]!, TAP_Y], [TAG_X[i + 1]!, TAP_Y], q, 62);
      return { x: p[0], y: p[1], angle: PEN_TILT - nod, opacity: 1 };
    }
    const q = clamp01((t - last - 0.1) / 0.65);
    return {
      x: TAG_X[3] + 210 * q * q,
      y: TAP_Y - 90 * smooth(q),
      angle: PEN_TILT - nod,
      opacity: 1,
    };
  }

  // 4. Mencentang kartu, lalu terlempar gembira: satu-satunya putaran penuh di cerita ini.
  if (t > CHECK_FROM - 0.6 && t < CHECK_TO + 0.95) {
    const tip = checkTip(t);
    if (t < CHECK_FROM) {
      const q = (t - CHECK_FROM + 0.6) / 0.6;
      const p = leap([470, 620], tip, q, 90);
      return { x: p[0], y: p[1], angle: PEN_TILT + 0.5 * (1 - smooth(q)), opacity: 1 };
    }
    if (t < CHECK_TO) return { x: tip[0], y: tip[1], angle: PEN_TILT + 0.1 * Math.sin(t * 9), opacity: 1 };
    const f = t - CHECK_TO;
    return { x: tip[0] + 110 * f, y: tip[1] - 330 * f + 900 * f * f, angle: PEN_TILT + (TURN * f) / 0.95, opacity: 1 };
  }
  return GONE;
}

// ---------------------------------------------------------------------------
// Gunting; x, y adalah porosnya, sudut 0 berarti bilahnya mengarah ke kiri

export const SCISSORS_SIZE = 1.8;
/** Titik potong di bilah, dari poros. */
const BITE = 34 * SCISSORS_SIZE;
const CUT_Y = LINE_Y + CUT_DROP;
/** Poros saat memotong: tengah dan kanan dari sisi kiri, yang kiri dari sisi kanan. */
const SNIPS = [
  { at: CUTS[0].at, x: TAG_X[CUTS[0].tag] - BITE },
  { at: CUTS[1].at, x: TAG_X[CUTS[1].tag] - BITE },
  { at: CUTS[2].at, x: TAG_X[CUTS[2].tag] + BITE },
] as const;
const COME = SCENE_STARTS[2] + 0.15;
const LEAVE = CUTS[2].at + 0.45;
const SNAP_TIME = 0.08;
/** Lama membuka lebar dan menahan sebelum mengatup. */
const READY_TIME = 0.55;

/** Bukaan bilah: santai saat berjalan, membuka lebar, menahan, lalu mengatup cepat. */
function openness(t: number): number {
  'worklet';
  let open = 0.2 + 0.07 * Math.sin(t * 7);
  for (const cut of CUTS) {
    const until = cut.at - t;
    if (until > READY_TIME || until < -0.75) continue;
    if (until > SNAP_TIME) open += (0.6 - open) * smooth((READY_TIME - until) / 0.3);
    else if (until > 0) open = 0.6 * Math.pow(until / SNAP_TIME, 0.6);
    // Tetap terkatup sesaat supaya potongannya terbaca, lalu melemas lagi.
    else open *= smooth((-until - 0.28) / 0.45);
  }
  return open;
}

/** Badan gunting di sekitar potongan: mundur ancang-ancang, menyergap, lalu terpental. */
function lunge(t: number): number {
  'worklet';
  let push = 0;
  for (const cut of CUTS) {
    const until = cut.at - t;
    if (until > READY_TIME || until < -0.9) continue;
    if (until > SNAP_TIME) push = -13 * smooth((READY_TIME - until) / 0.35);
    else if (until > 0) push = 6 - 19 * (until / SNAP_TIME);
    else push = 6 * Math.exp(9 * until) * Math.cos(26 * until) + 11 * Math.exp(6 * until) * Math.sin(20 * until);
  }
  return push;
}

/** `face` 1 = menghadap kiri, -1 = menghadap kanan; di antaranya sedang membalik badan. */
export interface ScissorsPose extends ToolPose {
  open: number;
  face: number;
}

export function scissorsPose(t: number): ScissorsPose {
  'worklet';
  if (t < COME || t > LEAVE + 1) return { ...GONE, open: 0, face: 1 };
  const open = openness(t);
  const push = lunge(t);
  const [a, b, c] = SNIPS;
  // Sampai di tempat sebelum ancang-ancang; badannya condong mengikuti laju, lalu tegak saat melambat.
  if (t < a.at) {
    const q = clamp01((t - COME) / (a.at - READY_TIME + 0.05 - COME));
    const s = 1 - Math.pow(1 - q, 3);
    return {
      x: mix(-110, a.x, s) + push,
      y: mix(640, CUT_Y, s) + 26 * Math.sin(s * Math.PI),
      angle: -0.75 * (1 - s) + 0.1 * Math.sin(q * Math.PI * 2) * q,
      opacity: 1,
      open,
      face: -1,
    };
  }
  if (t < b.at) {
    const q = clamp01((t - a.at - 0.3) / (b.at - READY_TIME - a.at - 0.25));
    const s = smooth(q);
    return {
      x: mix(a.x, b.x, s) + push,
      y: CUT_Y + 20 * Math.sin(s * Math.PI),
      angle: 0.24 * Math.sin(q * Math.PI * 2) * (1 - 0.4 * q),
      opacity: 1,
      open,
      face: -1,
    };
  }
  if (t < c.at) {
    // Mundur sambil membalik badan, lalu memotong dari arah sebaliknya.
    const q = clamp01((t - b.at - 0.35) / (c.at - READY_TIME - b.at - 0.3));
    const s = smooth(q);
    const face = -Math.cos(Math.PI * smooth((q - 0.15) / 0.55));
    return {
      x: mix(b.x, c.x, s) - push * face,
      y: CUT_Y + 38 * Math.sin(s * Math.PI),
      angle: 0.2 * Math.sin(q * Math.PI),
      opacity: 1,
      open,
      face,
    };
  }
  // Selesai: mundur keluar ke kanan.
  const f = Math.max(0, t - LEAVE);
  return {
    x: c.x + 340 * f * f - push,
    y: CUT_Y + 46 * smooth(f),
    angle: 0.16 * Math.sin(f * 5),
    opacity: 1,
    open,
    face: 1,
  };
}

// ---------------------------------------------------------------------------
// Penggaris; x, y adalah tengahnya, sudut 0 berarti rebah

export const RULER = { width: 330, height: 28 } as const;
const REST_Y = LINE_Y + 7 + RULER.height / 2;
/** Tengah penggaris saat berdiri; ujung atasnya tetap di bawah teks dua baris. */
const STAND_Y = LINE_Y + 38;
const RULER_IN = SCENE_STARTS[4] + 0.1;
const RULER_OUT = TAPS[3]! + 0.75;

export function rulerPose(t: number): ToolPose {
  'worklet';
  if (t < RULER_IN || t > RULER_OUT + 1.1) return GONE;
  if (t < SCENE_STARTS[5]) {
    // Jatuh tegak dari atas, lalu menyapu sambil tersendat di tiap gulungan.
    const drop = springOut((t - RULER_IN) / 0.75);
    const busy = smooth((t - SWEEP.from) / 0.2) * (1 - smooth((t - SWEEP.to + 0.3) / 0.3));
    return {
      x: sweepX(t),
      y: mix(-260, STAND_Y, drop) + 7 * busy * Math.sin(t * 11),
      angle: -Math.PI / 2 + busy * (0.1 + 0.09 * Math.sin(t * 8)) + 0.12 * (1 - drop),
      opacity: 1,
    };
  }
  if (t < RULER_OUT) {
    // Rebah ke bawah garis; ikut tersentak tiap kali pulpen mengetuk.
    const lie = springOut((t - SCENE_STARTS[5]) / 1.1);
    let jolt = 0;
    for (const tap of TAPS) if (t > tap) jolt += 5 * Math.exp(-9 * (t - tap)) * Math.sin(22 * (t - tap));
    return {
      x: mix(SWEEP.right, 195, lie),
      y: mix(STAND_Y, REST_Y, lie) + jolt,
      angle: (-Math.PI / 2) * (1 - lie),
      opacity: 1,
    };
  }
  // Satu ujungnya lepas, lalu terjatuh.
  const f = t - RULER_OUT;
  return { x: 195 - 40 * f, y: REST_Y + 760 * f * f, angle: 1.5 * f * f + 0.5 * f, opacity: 1 - smooth((f - 0.75) / 0.3) };
}
