/**
 * Cerita pembuka pertama kali "benang kusut jadi garis lurus" (awal dari Figma 22:5774,
 * geraknya dikembangkan atas permintaan pemilik). Satuan: bingkai 390 x 844.
 * Semua posisi fungsi murni dari waktu, supaya bisa dijeda dan dilompati.
 */
import { samplePath } from './pathMorph.ts';
import { DAILY } from './splashDaily.ts';
import { points, type Bezier, type Key } from './splashTimeline.ts';

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = [0, 1.8, 4.6, 7.4, 10.2, 12.8, 15.8, 17.8, 20, 22] as const;
export const STORY_END = 23.6;
export const STORY_EXIT_MS = 750;

export function sceneAt(t: number): number {
  'worklet';
  let scene = 0;
  for (let i = 1; i < SCENE_STARTS.length; i++) if (t >= SCENE_STARTS[i]!) scene = i;
  return scene;
}

function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** 0..1 dengan sedikit lewat lalu mengendap, seperti benang yang dihentak. */
export function springOut(x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6 * x) * Math.cos(7.5 * x) * (1 - x * x * x);
}

function smooth(x: number): number {
  'worklet';
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

// ---------------------------------------------------------------------------
// Benang

export const ROPE_POINTS = 96;
export const ROPE_WIDTH = 6;
/** Daerah tegak yang dilalui benang (kanvasnya). */
export const ROPE_BAND = { top: 190, height: 400 } as const;

const rope = (d: string) => samplePath(d, ROPE_POINTS);

/** Bentuk benang untuk adegan 0..5; adegan 6 melengkung jadi lingkaran lalu bingkai. */
export const ROPE_SHAPES: readonly number[][] = [
  rope('M -20 430 C 50 340 110 500 200 424 C 280 356 340 470 410 410'),
  rope('M -20 300 C 70 330 130 345 200 340 C 270 335 340 318 410 296'),
  rope('M -20 290 C 60 345 130 300 215 368 C 290 425 345 300 410 300'),
  // Kusut tetapi lapang: tiga simpul berjajar, tidak saling menimpa.
  rope(
    'M -20 392 C 50 396 168 316 130 250 C 100 200 34 256 70 326 C 112 408 236 396 262 330 C 290 258 196 216 180 286 C 166 350 262 440 322 390 C 372 348 330 268 292 300 C 262 326 330 372 410 352'
  ),
  rope('M -20 362 C 70 318 140 410 195 364 C 250 318 320 400 410 352'),
  rope('M -20 340 C 100 340 290 340 410 340'),
];

/** Bingkai akhir benang: seukuran kartu logo (tengah x, tengah y, setengah sisi). */
const RING = { x: 195, y: 445, r: 106, lineY: 340, lineLength: 430 } as const;

/**
 * Garis lurus ditekuk jadi lingkaran (selalu berupa busur mulus, tanpa sudut),
 * lalu lingkarannya dipipihkan pelan-pelan jadi persegi membulat.
 */
function ringPoint(along: number, bend: number, square: number, axis: 0 | 1): number {
  'worklet';
  const s = along - 0.5;
  if (square > 0) {
    const a = s * Math.PI * 2;
    const n = 2 + 4 * square;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    const r = RING.r * Math.pow(Math.pow(Math.abs(sin), n) + Math.pow(Math.abs(cos), n), -1 / n);
    return axis === 0 ? RING.x + r * sin : RING.y - r * cos;
  }
  const theta = Math.max(0.001, Math.PI * 2 * bend);
  const length = RING.lineLength + (Math.PI * 2 * RING.r - RING.lineLength) * bend;
  const radius = length / theta;
  const top = RING.lineY + (RING.y - RING.r - RING.lineY) * bend;
  return axis === 0 ? RING.x + radius * Math.sin(s * theta) : top + radius * (1 - Math.cos(s * theta));
}

/** Per adegan: [lebar ayunan, kecepatan ayunan] benang. */
const BREATH: readonly (readonly [number, number])[] = [
  [7, 2.6],
  [3, 2],
  [4, 2.4],
  [5, 4.5],
  [3, 3.6],
  [1.6, 2],
];

/** Titik benang (x, y bergantian) pada waktu t, ditulis ke `out`. */
export function ropeAt(t: number, out: number[]): number[] {
  'worklet';
  const last = ROPE_SHAPES.length - 1;
  if (sceneAt(t) > last) {
    const since = t - SCENE_STARTS[last + 1]!;
    const bend = smooth(since / 1.4);
    const square = smooth((since - 1.25) / 0.6);
    for (let i = 0; i < ROPE_POINTS; i++) {
      const along = i / (ROPE_POINTS - 1);
      out[i * 2] = ringPoint(along, bend, square, 0);
      out[i * 2 + 1] = ringPoint(along, bend, square, 1);
    }
    return out;
  }
  const scene = sceneAt(t);
  const from = ROPE_SHAPES[Math.max(0, scene - 1)]!;
  const to = ROPE_SHAPES[scene]!;
  const start = SCENE_STARTS[scene]!;
  const before = BREATH[Math.max(0, scene - 1)]!;
  const now = BREATH[scene]!;
  for (let i = 0; i < ROPE_POINTS; i++) {
    const along = i / (ROPE_POINTS - 1);
    // Hentakan merambat dari kiri ke kanan.
    const local = (t - start - along * 0.35) / 1.25;
    const p = scene === 0 ? 1 : springOut(local);
    const blend = smooth(local);
    const phase = along * 14;
    const wave =
      before[0] * (1 - blend) * Math.sin(phase - t * before[1]) + now[0] * blend * Math.sin(phase - t * now[1]);
    out[i * 2] = from[i * 2]! + (to[i * 2]! - from[i * 2]!) * p;
    out[i * 2 + 1] = from[i * 2 + 1]! + (to[i * 2 + 1]! - from[i * 2 + 1]!) * p + wave;
  }
  return out;
}

/** [bagian benang yang tergambar, opacity] */
export const ROPE_DRAW = points([
  [0.25, [0, 1], [0.4, 0, 0.2, 1]],
  [1.7, [1, 1]],
  [SCENE_STARTS[7] + 0.25, [1, 1]],
  [SCENE_STARTS[7] + 0.75, [1, 0]],
]);

// ---------------------------------------------------------------------------
// Barang jadwal yang tergantung di benang

export type TagKind = 'quiz' | 'practicum' | 'task' | 'meeting' | 'exam';
export const TAG_KINDS: readonly TagKind[] = [
  'quiz', 'practicum', 'task', 'meeting', 'exam', 'practicum', 'task', 'meeting', 'quiz', 'exam',
];
export const TAG_SIZE = { w: 84, h: 42 } as const;

/** Tergantung: [posisi di benang 0..1, panjang tali]. */
type Hang = readonly [number, number];
/** Adegan 1..5: tempat gantung tiap barang; null = tidak tergantung. */
const HANGS: readonly (readonly (Hang | null)[])[] = [
  [null, null, null, null, null, null, null, null, null, null],
  [[0.15, 14], [0.26, 84], [0.37, 22], [0.48, 96], [0.58, 16], [0.68, 175], [0.76, 24], [0.83, 92], null, null],
  [[0.15, 14], [0.26, 84], [0.37, 22], [0.48, 96], [0.58, 16], null, [0.76, 24], [0.83, 92], null, null],
  // Kusut: cukup lima barang, di tempat yang tidak saling menimpa.
  [[0.25, 14], [0.31, 14], [0.4, 14], [0.76, 30], [0.92, 14], null, null, null, null, null],
  [[0.34, 18], [0.44, 52], [0.56, 20], [0.66, 56], null, null, null, null, null, null],
  [[0.17, 46], [0.39, 46], [0.61, 46], [0.83, 46], null, null, null, null, null, null],
];
/** Adegan 6: masuk ke dalam kartu (titik tengah atas). */
const IN_CARD: readonly (readonly [number, number] | null)[] = [
  [148, 396], [148, 466], [242, 466], [242, 396], null, null, null, null, null, null,
];
const CARD_CENTER: readonly [number, number] = [195, 445];
/** Barang yang talinya putus di adegan "tertunda". */
export const SNAPPED_TAG = 5;
/** Talinya digunting sekian detik sesudah adegan mulai. */
export const SNAP_DELAY = 1.1;
/** [posisi di benang, panjang tali] barang itu sebelum digunting. */
export const SNAPPED_HANG = [0.68, 175] as const;

export interface TagPose {
  /** Titik gantung. */
  x: number;
  y: number;
  /** Panjang tali; 0 = tanpa tali. */
  thread: number;
  /** Miring, radian. */
  angle: number;
  scale: number;
  opacity: number;
}

/** Ayunan bandul yang meredam setelah dihentak `since` detik lalu. */
function swing(since: number, seed: number, amount: number): number {
  'worklet';
  if (since < 0) return 0;
  return amount * Math.exp(-1.8 * since) * Math.sin(6 * since + seed);
}

function ropePointAt(line: readonly number[], along: number, axis: 0 | 1): number {
  'worklet';
  const f = clamp01(along) * (ROPE_POINTS - 1);
  const i = Math.min(ROPE_POINTS - 2, Math.floor(f));
  const q = f - i;
  return line[i * 2 + axis]! * (1 - q) + line[(i + 1) * 2 + axis]! * q;
}

function hangPose(index: number, t: number, scene: number, line: readonly number[]): TagPose | null {
  'worklet';
  const hang = HANGS[scene]?.[index];
  if (!hang) return null;
  const start = SCENE_STARTS[scene]!;
  const prev = HANGS[scene - 1]?.[index] ?? hang;
  const move = springOut((t - start - index * 0.05) / 1.2);
  const along = prev[0] + (hang[0] - prev[0]) * move;
  const thread = prev[1] + (hang[1] - prev[1]) * move;
  const storm = scene === 3 ? 0.11 * Math.sin(t * 4.5 + index * 1.7) : 0;
  return {
    x: ropePointAt(line, along, 0),
    y: ropePointAt(line, along, 1),
    thread,
    angle: swing(t - start, index * 2.1, 0.34) + 0.045 * Math.sin(t * 2.3 + index) + storm,
    scale: 1,
    opacity: 1,
  };
}

/** Lama jatuh dan saat mendarat di benang untuk adegan "padat". */
const DROP_TIME = 0.7;
const DROP_FROM = 170;
export function landingAt(index: number): number {
  'worklet';
  return SCENE_STARTS[1] + 0.15 + index * 0.14 + DROP_TIME;
}

/** Posisi satu barang pada waktu t; `line` adalah hasil `ropeAt(t)`. */
export function tagPose(index: number, t: number, line: readonly number[]): TagPose {
  'worklet';
  const hidden: TagPose = { x: -200, y: -200, thread: 0, angle: 0, scale: 1, opacity: 0 };
  const scene = sceneAt(t);

  if (scene >= 1 && scene <= 5) {
    const pose = hangPose(index, t, scene, line);
    if (pose) {
      if (scene === 1) {
        const land = landingAt(index);
        const fall = clamp01((t - (land - DROP_TIME)) / DROP_TIME);
        if (fall <= 0) return hidden;
        if (fall < 1) {
          // Muncul di bawah teks adegan, tidak jatuh menimpanya.
          pose.y = DROP_FROM + (pose.y - DROP_FROM) * fall * fall;
          pose.opacity = smooth(fall * 3);
          pose.angle = (1 - fall) * (index % 2 === 0 ? -0.5 : 0.5);
          return pose;
        }
        pose.angle = swing(t - land, 0, index % 2 === 0 ? 0.32 : -0.32);
      }
      // Muncul lagi setelah sempat lepas.
      if (scene > 1 && !HANGS[scene - 1]![index]) pose.opacity = smooth((t - SCENE_STARTS[scene]!) / 0.35);
      return pose;
    }
    // Baru saja lepas: jatuh bebas sambil berputar.
    const last = HANGS[scene - 1]?.[index];
    if (!last) return hidden;
    const delay = index === SNAPPED_TAG && scene === 2 ? SNAP_DELAY : 0.05 + (index % 4) * 0.12;
    const fall = t - SCENE_STARTS[scene]! - delay;
    const held = fall < 0 ? line : ropeAt(SCENE_STARTS[scene]! + delay, []);
    const x = ropePointAt(held, last[0], 0);
    const y = ropePointAt(held, last[0], 1);
    if (fall < 0) return { x, y, thread: last[1], angle: swing(-fall, index, 0.2), scale: 1, opacity: 1 };
    const side = index % 2 === 0 ? -1 : 1;
    return {
      x: x + side * 50 * fall,
      y: y + 500 * fall * fall - 60 * fall,
      thread: last[1] * Math.max(0, 1 - fall * 4),
      angle: side * 3.2 * fall,
      scale: 1,
      // Di adegan kusut yang lepas cepat hilang, supaya tidak menambah ramai.
      opacity: 1 - smooth(scene === 3 ? (fall - 0.3) / 0.35 : (fall - 0.8) / 0.4),
    };
  }

  if (scene >= 6) {
    const spot = IN_CARD[index];
    const hang = HANGS[5]![index];
    if (!spot || !hang) return hidden;
    const held = ropeAt(SCENE_STARTS[6] - 0.001, []);
    const fromX = ropePointAt(held, hang[0], 0);
    const fromY = ropePointAt(held, hang[0], 1) + hang[1];
    // Terbang melengkung masuk ke kartu.
    const p = smooth((t - SCENE_STARTS[6] - index * 0.12) / 1.3);
    const arc = Math.sin(p * Math.PI);
    const sink = smooth((t - SCENE_STARTS[7] - index * 0.05) / 0.5);
    const x = fromX + (spot[0] - fromX) * p;
    const y = fromY + (spot[1] - fromY) * p - arc * 26;
    // Tali ditarik dari atas; kartunya sendiri tidak meloncat.
    const thread = hang[1] * Math.max(0, 1 - p * 4);
    return {
      x: x + (CARD_CENTER[0] - x) * sink,
      y: y + (CARD_CENTER[1] - y) * sink - thread,
      thread,
      angle: arc * (index % 2 === 0 ? -0.35 : 0.35),
      scale: 1 - 0.75 * sink,
      opacity: 1 - smooth((sink - 0.5) / 0.5),
    };
  }

  return hidden;
}

/** Benang melendut di tempat barang tergantung. Mengubah `line`. */
export function sagRope(t: number, line: number[]): number[] {
  'worklet';
  const scene = sceneAt(t);
  if (scene < 1 || scene > 5) return line;
  const weight = scene === 5 ? 3 : 5;
  for (let index = 0; index < TAG_KINDS.length; index++) {
    const now = HANGS[scene]![index];
    const before = HANGS[scene - 1]![index];
    const spot = now ?? before;
    if (!spot) continue;
    let load: number;
    if (scene === 1) load = springOut((t - landingAt(index)) / 0.9);
    else {
      const change = springOut((t - SCENE_STARTS[scene]! - (now ? 0 : 0.6)) / 1.2);
      load = (before ? 1 : 0) + ((now ? 1 : 0) - (before ? 1 : 0)) * change;
    }
    if (load === 0) continue;
    const center = spot[0] * (ROPE_POINTS - 1);
    for (let i = Math.max(0, Math.floor(center) - 9); i <= Math.min(ROPE_POINTS - 1, Math.ceil(center) + 9); i++) {
      const d = (i - center) / 5;
      line[i * 2 + 1] = line[i * 2 + 1]! + weight * load * Math.exp(-d * d);
    }
  }
  return line;
}

// ---------------------------------------------------------------------------
// Teks, jam, logo, dan tombol

const EASE_MOVE: Bezier = [0.6, 0, 0.25, 1];

/** [opacity, geser Y] elemen milik satu adegan. */
function only(scene: number, delay = 0.15, length = 0.4): Key[] {
  const start = SCENE_STARTS[scene]! + delay;
  const end = SCENE_STARTS[scene + 1]!;
  return points([
    [start, [0, 18]],
    [start + length, [1, 0]],
    [end - 0.1, [1, 0]],
    [end + 0.2, [0, -14]],
  ]);
}

export const CAPTION_SCENES = [1, 2, 3, 4, 5] as const;
export const CAPTIONS = CAPTION_SCENES.map((scene) => only(scene));
export const HOURS_FADE = only(5, 0.6, 0.35);
export const HOURS = ['07.30', '10.00', '13.00', '19.00'] as const;
export const HOURS_X = [72, 156, 238, 316] as const;
export const HOURS_Y = 312;

/** Adegan kata memakai gerak splash harian, diperlambat. */
const WORD_AT = SCENE_STARTS[8] + 0.45;
const WORD_SLOW = 1.5;
/** Waktu cerita ke waktu splash harian. */
export function wordTime(t: number): number {
  'worklet';
  return DAILY.yellow[0]!.t + (t - WORD_AT) / WORD_SLOW;
}

/** [skala, opacity] kartu logo muncul dari dalam bingkai benang. */
export const LOGO_IN = points([
  [SCENE_STARTS[7], [0.55, 0], [0.2, 0.9, 0.3, 1.25]],
  [SCENE_STARTS[7] + 0.55, [1, 1]],
]);
/** [geser Y, opacity] cincin jatuh. */
export const RINGS_IN = points([
  [SCENE_STARTS[7] + 0.3, [-60, 0], [0.55, 0, 1, 0.45]],
  [SCENE_STARTS[7] + 0.65, [0, 1]],
]);
/** [goresan pendek, goresan panjang] centang besar di kartu, 0..1. */
export const CHECK_DRAW = points([
  [SCENE_STARTS[7] + 0.75, [0, 0], [0.4, 0, 1, 1]],
  [SCENE_STARTS[7] + 1.05, [1, 0], [0.2, 0.8, 0.3, 1]],
  [SCENE_STARTS[7] + 1.55, [1, 1]],
]);
/** [skala] centang menghentak begitu selesai digores. */
export const CHECK_POP = points([
  [SCENE_STARTS[7] + 1.55, [1]],
  [SCENE_STARTS[7] + 1.7, [1.14]],
  [SCENE_STARTS[7] + 1.95, [1]],
]);
/** [opacity centang, opacity huruf K, skala huruf K] */
export const CHECK_TO_LETTER = points([
  [SCENE_STARTS[8], [1, 0, 0.6]],
  [SCENE_STARTS[8] + 0.25, [0, 1, 1.1]],
  [SCENE_STARTS[8] + 0.45, [0, 1, 1]],
]);

export const TAGLINE_IN = points([
  [SCENE_STARTS[9], [0, 14]],
  [SCENE_STARTS[9] + 0.45, [1, 0]],
]);
/** [opacity, geser Y] tombol akhir. */
export const BUTTON_IN = points([
  [STORY_END - 0.6, [0, 18]],
  [STORY_END - 0.15, [1, 0]],
]);

export const STORY_LAYOUT = {
  captionTop: 118,
  wordCenterY: 354,
  taglineTop: 402,
  button: { top: 600, width: 258, height: 72 },
  replayGap: 22,
  /** Tepi bergelombang tirai keluar, lebar gelombang dalam satuan bingkai. */
  exitWave: { reach: 42, width: 7 },
} as const;
