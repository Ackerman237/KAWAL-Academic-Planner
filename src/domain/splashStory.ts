/**
 * Cerita pembuka pertama kali "benang kusut jadi garis lurus" (awal dari Figma 22:5774,
 * geraknya dikembangkan atas permintaan pemilik). Satuan: bingkai 390 x 844.
 * Semua posisi fungsi murni dari waktu, supaya bisa dijeda dan dilompati.
 *
 * Alur: pulpen menggambar benang; barang menggantung; gunting memotong tali; benang
 * bergulung jadi kusut; penggaris menyapu lurus; pulpen menandai jam; benang membingkai
 * barang jadi kartu; pulpen mencentang; centang jadi huruf K; K jadi kata KAWAL.
 */
import type { KShape } from './kMorph.ts';
import { LOGO } from './logoMark.ts';
import { DAILY } from './splashDaily.ts';
import { points, sample, type Bezier, type Key } from './splashTimeline.ts';

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = [0, 3.4, 7.6, 13.5, 17.3, 21.5, 26.3, 28.7, 31.7, 35.4] as const;
export const STORY_END = 37.2;
export const STORY_EXIT_MS = 750;

export function sceneAt(t: number): number {
  'worklet';
  let scene = 0;
  for (let i = 1; i < SCENE_STARTS.length; i++) if (t >= SCENE_STARTS[i]!) scene = i;
  return scene;
}

export function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smooth(x: number): number {
  'worklet';
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

/** 0..1 dengan sedikit lewat lalu mengendap, seperti benang yang dihentak. */
export function springOut(x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6 * x) * Math.cos(7.5 * x) * (1 - x * x * x);
}

// ---------------------------------------------------------------------------
// Barang jadwal: empat yang bertahan dan tiga yang talinya digunting

export type TagKind = 'quiz' | 'practicum' | 'task' | 'meeting' | 'exam';
export const TAG_KINDS: readonly TagKind[] = ['quiz', 'practicum', 'task', 'meeting', 'exam', 'task', 'practicum'];
export const TAG_SIZE = { w: 84, h: 42 } as const;
/** Barang 0..3 bertahan sampai akhir. */
export const KEPT = 4;

/** Tempat gantung tiap barang di benang; tidak pernah bergeser sepanjang cerita. */
export const TAG_X = [50, 147, 243, 340, 98, 195, 292] as const;
const SHORT_THREAD = 16;
const LONG_THREAD = 130;
/** Tali barang bertahan sesudah ditandai pulpen: turun ke bawah penggaris. */
const PLAN_THREAD = 52;
/** Jarak titik gunting dari benang. */
export const CUT_DROP = 95;

/** Barang bertahan ditarik masuk dari kanan di sepanjang benang, seperti jemuran. */
const SLIDE_TIME = 1.35;
const SLIDE_FROM = 420;
const SLIDE_AT = [0, 1, 2, 3].map((i) => SCENE_STARTS[1] + 0.25 + i * 0.08);
/** Tali panjang digambar pulpen dari benang ke bawah; barangnya mekar di ujungnya. */
export const THREAD_DRAWS = [4, 5, 6].map((tag, i) => ({ tag, at: SCENE_STARTS[1] + 1.65 + i * 0.72 }));
export const THREAD_TIME = 0.4;
export const THREAD_DRAWN = 105;
/** Saat tiap barang mulai membebani benang. */
const LANDING = TAG_KINDS.map((_, i) =>
  i < KEPT ? SLIDE_AT[i]! : THREAD_DRAWS[i - KEPT]!.at + THREAD_TIME
);

/** Sisa jarak barang `index` ke tempatnya selama ditarik masuk. */
function slideLeft(index: number, t: number): number {
  'worklet';
  if (index >= KEPT) return 0;
  const left = 1 - clamp01((t - SLIDE_AT[index]!) / SLIDE_TIME);
  return SLIDE_FROM * left * left * left;
}

/** Barang 5 (tengah), 6 (kanan), lalu 4 (kiri). */
export const CUTS = [
  { tag: 5, at: SCENE_STARTS[2] + 1.6 },
  { tag: 6, at: SCENE_STARTS[2] + 2.95 },
  { tag: 4, at: SCENE_STARTS[2] + 4.5 },
] as const;
const NEVER = 999;
/** Lama tali tertarik kencang sebelum putus. */
export const PULL_TIME = 0.12;
const CUT_AT = TAG_KINDS.map((_, i) => CUTS.find((c) => c.tag === i)?.at ?? NEVER);

/** Saat pulpen mengetuk tiap jam di adegan "atur rencana". */
export const TAPS = [0, 1, 2, 3].map((i) => SCENE_STARTS[5] + 1.3 + i * 0.6);

/** Penggaris menyapu benang kusut dari kiri ke kanan. */
export const SWEEP = { from: SCENE_STARTS[4] + 0.9, to: SCENE_STARTS[4] + 3.3, left: 14, right: 372 } as const;
export function sweepX(t: number): number {
  'worklet';
  return SWEEP.left + (SWEEP.right - SWEEP.left) * smooth((t - SWEEP.from) / (SWEEP.to - SWEEP.from));
}

// ---------------------------------------------------------------------------
// Benang

export const ROPE_POINTS = 120;
export const ROPE_WIDTH = 6;
/** Daerah tegak yang dilalui benang (kanvasnya). */
export const ROPE_BAND = { top: 230, height: 340 } as const;

/** Benang diam di ketinggian ini sepanjang cerita. */
export const LINE_Y = 340;
const LINE_LEFT = -20;
const LINE_LENGTH = 430;
export function alongOf(x: number): number {
  'worklet';
  return (x - LINE_LEFT) / LINE_LENGTH;
}

const LOOP_GAP = (TAG_X[1] - TAG_X[0]) / LINE_LENGTH;
const LOOP_AT = (TAG_X[0] - LINE_LEFT) / LINE_LENGTH;

/** Kartu logo di cerita; benang membingkainya persis. */
const CARD = { width: 140, x: 195, y: 380 } as const;
const CARD_SCALE = CARD.width / LOGO.card.w;
export const STORY_LOGO = {
  width: CARD.width,
  left: CARD.x - CARD.width / 2,
  top: CARD.y - (LOGO.card.y + LOGO.card.h / 2) * CARD_SCALE,
} as const;
/** Titik di kartu logo ke bingkai layar. */
export function onCard(p: readonly [number, number]): [number, number] {
  'worklet';
  return [STORY_LOGO.left + p[0] * CARD_SCALE, STORY_LOGO.top + p[1] * CARD_SCALE];
}

/**
 * Garis lurus ditekuk jadi lingkaran (selalu berupa busur mulus, tanpa sudut),
 * lalu lingkarannya dipipihkan pelan-pelan jadi persegi membulat.
 */
function ringPoint(along: number, bend: number, square: number): [number, number] {
  'worklet';
  const r = CARD.width / 2;
  const s = along - 0.5;
  if (square > 0) {
    const a = s * Math.PI * 2;
    const n = 2 + 4 * square;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    const q = r * Math.pow(Math.pow(Math.abs(sin), n) + Math.pow(Math.abs(cos), n), -1 / n);
    return [CARD.x + q * sin, CARD.y - q * cos];
  }
  const theta = Math.max(0.001, Math.PI * 2 * bend);
  const length = LINE_LENGTH + (Math.PI * 2 * r - LINE_LENGTH) * bend;
  const radius = length / theta;
  const top = LINE_Y + (CARD.y - r - LINE_Y) * bend;
  return [CARD.x + radius * Math.sin(s * theta), top + radius * (1 - Math.cos(s * theta))];
}

/** Satu titik benang pada waktu t; `along` 0 (kiri) sampai 1 (kanan). */
export function ropePoint(t: number, along: number): [number, number] {
  'worklet';
  if (t >= SCENE_STARTS[6]) {
    const since = t - SCENE_STARTS[6];
    return ringPoint(along, smooth(since / 1.5), smooth((since - 1.35) / 0.65));
  }
  const baseX = LINE_LEFT + LINE_LENGTH * along;
  const edge = smooth(along / 0.1) * smooth((1 - along) / 0.1);
  const phase = Math.PI + (Math.PI * 2 * (along - LOOP_AT)) / LOOP_GAP;

  // Goresan tangan pulpen: bergelombang dengan satu lingkaran di tengah, lalu ditarik kencang.
  const hand = 1 - springOut((t - SCENE_STARTS[1] + 0.35) / 1.1);
  const c = (along - 0.5) / 0.1;
  let coil = 34 * Math.exp(-c * c) * hand;
  let y = LINE_Y + 22 * Math.sin(along * 9.5 + 0.4) * hand;
  let x = baseX;

  // Kusut: benang bergulung di tempat, dari tengah ke tepi, sampai disapu penggaris.
  if (t > SCENE_STARTS[3] && t < SWEEP.to + 0.3) {
    const grow = springOut((t - SCENE_STARTS[3] - 0.1 - Math.abs(along - 0.5) * 0.9) / 1.6);
    const ahead = t < SWEEP.from ? 1 : smooth((baseX - sweepX(t) + 4) / 44);
    const uneven = 0.95 + 0.17 * Math.sin(along * 13 + 0.6) + 0.05 * Math.sin(t * 4 + along * 9);
    const knot = 44 * uneven * grow * ahead * edge;
    coil += knot;
    x += 0.16 * knot * Math.sin(phase * 1.63 + 1);
    y += 0.24 * knot * Math.cos(phase * 0.71 + 2);
  }
  x -= coil * Math.sin(phase);
  y -= coil * Math.cos(phase);

  // Napas kecil supaya benang tidak pernah beku, berhenti sebelum membingkai.
  const calm = 1 - smooth((t - SCENE_STARTS[6] + 0.5) / 0.45);
  y += 2.2 * calm * smooth((t - 2.5) / 0.8) * Math.sin(along * 14 - t * 2.4);

  // Melendut oleh barang yang menggantung, membal saat talinya digunting.
  if (t > SCENE_STARTS[1]) {
    for (let i = 0; i < TAG_X.length; i++) {
      // Talinya ditarik kencang oleh bilah yang mengatup, lalu benangnya membal begitu putus.
      const pull = 1 + 2.6 * smooth((t - CUT_AT[i]! + PULL_TIME) / PULL_TIME);
      const load = springOut((t - LANDING[i]!) / 0.9) * pull * (1 - springOut((t - CUT_AT[i]!) / 0.8));
      if (load === 0) continue;
      const d = (baseX - TAG_X[i]! - slideLeft(i, t)) / 24;
      if (d > -3 && d < 3) y += 5 * load * calm * Math.exp(-d * d);
    }
  }
  return [x, y];
}

/** Titik benang (x, y bergantian) pada waktu t. */
export function ropeAt(t: number): number[] {
  'worklet';
  const out: number[] = [];
  for (let i = 0; i < ROPE_POINTS; i++) {
    const p = ropePoint(t, i / (ROPE_POINTS - 1));
    out.push(p[0], p[1]);
  }
  return out;
}

/** [bagian benang yang tergambar, ketebalan] */
export const ROPE_DRAW = points([
  [0.9, [0, 1], [0.35, 0, 0.45, 1]],
  [2.7, [1, 1]],
  [SCENE_STARTS[7] + 0.25, [1, 1]],
  [SCENE_STARTS[7] + 0.6, [1, 0]],
]);

// ---------------------------------------------------------------------------
// Posisi barang

/** Di dalam bingkai benang (titik tengah atas), sebelum jadi kartu logo. */
const IN_CARD: readonly (readonly [number, number])[] = [
  [164, 345], [164, 389], [226, 389], [226, 345],
];
const IN_CARD_SCALE = 0.62;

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
  /** Liukan sisa tali yang ikut jatuh. */
  wave?: number;
}

/** Ayunan bandul yang meredam setelah dihentak `since` detik lalu. */
function swing(since: number, amount: number): number {
  'worklet';
  if (since < 0) return 0;
  return amount * Math.exp(-1.8 * since) * Math.sin(6 * since);
}

/** Lantai tempat barang kanan memantul (tepi atas kartu). */
const FLOOR_Y = 768;

function cutPose(index: number, t: number): TagPose {
  'worklet';
  const cut = CUT_AT[index]!;
  const along = alongOf(TAG_X[index]!);
  const since = t - cut;

  const from = ropePoint(cut, along);
  let x = from[0];
  // Tepi atas kartu.
  let y = from[1] + LONG_THREAD;
  let angle = 0;
  if (index === CUTS[0].tag) {
    // Tersentak naik sedikit, lalu jatuh oleng.
    y += 820 * since * since - 70 * since;
    angle = 0.3 * Math.sin(since * 9) * Math.exp(-2 * since) - 0.6 * since;
  } else if (index === CUTS[1].tag) {
    // Jatuh, memantul sekali di bawah, lalu keluar.
    const fall = Math.sqrt((FLOOR_Y - y) / 700);
    if (since < fall) {
      y += 700 * since * since;
      angle = 0.5 * smooth(since / fall);
    } else {
      const f = since - fall;
      x += 110 * f;
      y = FLOOR_Y - 420 * f + 1000 * f * f;
      angle = 0.5 - 1.1 * smooth(f / 0.5);
    }
  } else {
    // Melayang berayun seperti selembar kertas.
    const sway = 2.9 * since;
    x += 46 * Math.sin(sway) + 14 * since;
    y += 130 * since + 60 * since * since + 9 * Math.sin(2 * sway);
    angle = -0.42 * Math.cos(sway) * smooth(since / 0.35);
  }
  // Sisa talinya meliuk ikut jatuh, lalu terselip habis.
  const thread = (LONG_THREAD - CUT_DROP) * (1 - smooth((y - 480) / 80));
  return {
    x: x + Math.sin(angle) * thread,
    y: y - Math.cos(angle) * thread,
    thread,
    angle,
    scale: 1,
    opacity: y > 960 ? 0 : 1,
    wave: 9 * Math.sin(since * 15),
  };
}

/** Posisi satu barang pada waktu t. */
export function tagPose(index: number, t: number): TagPose {
  'worklet';
  const land = LANDING[index]!;
  const kept = index < KEPT;
  if (t < (kept ? land : land - THREAD_TIME)) {
    return { x: -200, y: -200, thread: 0, angle: 0, scale: 1, opacity: 0 };
  }
  const side = index % 2 === 0 ? -1 : 1;
  const along = alongOf(TAG_X[index]! + slideLeft(index, t));
  if (t >= CUT_AT[index]!) return cutPose(index, t);

  if (t >= SCENE_STARTS[6]) {
    // Terbang melengkung masuk ke bingkai, lalu tenggelam di balik kartu logo.
    const spot = IN_CARD[index]!;
    const p = smooth((t - SCENE_STARTS[6] - 0.1 - index * 0.13) / 1.3);
    const arc = Math.sin(p * Math.PI);
    const sink = smooth((t - SCENE_STARTS[7] - index * 0.04) / 0.45);
    const thread = PLAN_THREAD * Math.max(0, 1 - p * 4);
    const x = TAG_X[index]! + (spot[0] - TAG_X[index]!) * p;
    const y = LINE_Y + PLAN_THREAD + (spot[1] - LINE_Y - PLAN_THREAD) * p + arc * 58;
    return {
      x: x + (CARD.x - x) * sink,
      y: y + (CARD.y - y) * sink - thread,
      thread,
      angle: arc * (index < 2 ? 0.5 : -0.5),
      scale: (1 + (IN_CARD_SCALE - 1) * p) * (1 - 0.7 * sink),
      opacity: 1 - smooth((sink - 0.6) / 0.4),
    };
  }

  const point = ropePoint(t, along);
  if (!kept) {
    // Talinya digambar dulu, lalu barangnya mekar dan memberati tali itu.
    const drawn = smooth((t - land + THREAD_TIME) / THREAD_TIME);
    const weigh = springOut((t - land) / 0.9);
    return {
      x: point[0],
      y: point[1],
      thread: THREAD_DRAWN * drawn + (LONG_THREAD - THREAD_DRAWN) * weigh,
      angle: swing(t - land, side * 0.24) + 0.04 * weigh * Math.sin(t * 2.3 + index),
      scale: Math.max(0.01, springOut((t - land) / 0.7)),
      opacity: 1,
    };
  }

  const stop = land + SLIDE_TIME;
  const drag = clamp01((stop - t) / SLIDE_TIME);
  const tap = t - TAPS[index]!;
  const passed = t > SWEEP.from ? (sweepX(t) - TAG_X[index]!) / 60 : -1;
  // Terombang-ambing selama benang kusut, tenang setelah dilewati penggaris.
  const storm =
    smooth((t - SCENE_STARTS[3]) / 1.2) * (1 - smooth(passed)) * 0.13 * Math.sin(t * 4.2 + index * 1.7);
  return {
    x: point[0],
    y: point[1],
    thread: SHORT_THREAD + (PLAN_THREAD - SHORT_THREAD) * springOut(tap / 0.8),
    angle:
      // Tertinggal di belakang selama ditarik, lalu terayun ke depan saat berhenti.
      -0.55 * drag * drag +
      swing(t - stop, 0.26) +
      swing(tap, side * 0.16) +
      storm +
      0.04 * Math.sin(t * 2.3 + index),
    scale: 1,
    opacity: 1,
  };
}

/** Sisa tali di benang sesudah putus: mengerut keriting ke atas lalu habis. */
export function stubLength(cutIndex: number, t: number): number {
  'worklet';
  const since = t - CUTS[cutIndex]!.at;
  if (since < 0 || since > 0.9) return 0;
  return CUT_DROP * (1 - smooth(since / 0.9));
}

/** Arah serpihan benang yang terlempar saat putus: [sudut, kecepatan]. */
const FLECKS = [
  [-2.7, 95], [-2.1, 130], [-1.5, 80], [-0.9, 125], [-0.35, 100], [0.4, 70], [2.6, 75],
] as const;
/** Serpihan sebagai potongan path, kosong bila tidak ada tali yang baru putus. */
export function flecksPath(t: number): string {
  'worklet';
  let d = '';
  for (const cut of CUTS) {
    const since = t - cut.at;
    if (since < 0 || since > 0.45) continue;
    const x = TAG_X[cut.tag]!;
    const y = LINE_Y + CUT_DROP;
    const far = 1 - Math.exp(-6 * since);
    const size = 9 * (1 - since / 0.45);
    for (const [a, speed] of FLECKS) {
      const fx = x + Math.cos(a) * (6 + speed * 0.45 * far);
      const fy = y + Math.sin(a) * (6 + speed * 0.45 * far) + 190 * since * since;
      d += `M${fx.toFixed(1)} ${fy.toFixed(1)}l${(Math.cos(a) * size).toFixed(1)} ${(Math.sin(a) * size).toFixed(1)}`;
    }
  }
  return d;
}

// ---------------------------------------------------------------------------
// Teks, jam, logo, dan tombol

/** [opacity, geser Y] teks milik satu adegan. */
function only(scene: number): Key[] {
  const start = SCENE_STARTS[scene]! + 0.15;
  const end = SCENE_STARTS[scene + 1]!;
  return points([
    [start, [0, 18]],
    [start + 0.4, [1, 0]],
    [end - 0.1, [1, 0]],
    [end + 0.2, [0, -14]],
  ]);
}

export const CAPTION_SCENES = [1, 2, 3, 4, 5] as const;
export const CAPTIONS = CAPTION_SCENES.map((scene) => only(scene));

export const HOURS = ['07.30', '10.00', '13.00', '19.00'] as const;
export const HOURS_Y = 308;
const EASE_POP: Bezier = [0.2, 0.9, 0.3, 1];
/** [opacity, skala] tiap jam muncul begitu pulpen mengangkat ujungnya. */
export const HOURS_IN = TAPS.map((tap) =>
  points([
    [tap + 0.12, [0, 0.3], EASE_POP],
    [tap + 0.32, [1, 1.22]],
    [tap + 0.5, [1, 1]],
    [SCENE_STARTS[6] - 0.15, [1, 1]],
    [SCENE_STARTS[6] + 0.15, [0, 0.8]],
  ])
);

/** Adegan kata memakai gerak splash harian, diperlambat. */
const WORD_AT = SCENE_STARTS[8] + 1.6;
const WORD_SLOW = 1.9;
/** Waktu cerita ke waktu splash harian. */
export function wordTime(t: number): number {
  'worklet';
  return DAILY.swallow[0]!.t + (t - WORD_AT) / WORD_SLOW;
}

/** [skala, opacity] kartu logo (beserta gantungannya) muncul dari dalam bingkai benang. */
export const LOGO_IN = points([
  [SCENE_STARTS[7], [0.55, 0], [0.2, 0.9, 0.3, 1.25]],
  [SCENE_STARTS[7] + 0.55, [1, 1]],
]);
/** [goresan pendek, goresan panjang] centang yang digores pulpen, 0..1. */
export const CHECK_DRAW = points([
  [SCENE_STARTS[7] + 0.95, [0, 0], [0.4, 0, 1, 1]],
  [SCENE_STARTS[7] + 1.25, [1, 0], [0.2, 0.6, 0.3, 1]],
  [SCENE_STARTS[7] + 1.75, [1, 1]],
]);
/** [skala] kartu menghentak begitu centang selesai, dan saat jadi huruf K. */
export const CARD_POP = points([
  [SCENE_STARTS[7] + 1.75, [1]],
  [SCENE_STARTS[7] + 1.9, [1.08]],
  [SCENE_STARTS[7] + 2.2, [1]],
  [SCENE_STARTS[8] + 0.1, [1]],
  [SCENE_STARTS[8] + 0.35, [0.94]],
  [SCENE_STARTS[8] + 0.85, [1.04]],
  [SCENE_STARTS[8] + 1.15, [1]],
]);
/** [0 = centang, 1 = K logo] ditekuk pelan, sedikit lewat, lalu pas. */
export const CHECK_TO_K = points([
  [SCENE_STARTS[8] + 0.1, [0], [0.55, 0, 0.3, 1]],
  [SCENE_STARTS[8] + 0.95, [1.04]],
  [SCENE_STARTS[8] + 1.2, [1]],
]);
/** Bentuk huruf K: digores, jadi K logo, lalu jadi K kata. */
export function storyK(t: number): KShape {
  'worklet';
  const draw = sample(t, CHECK_DRAW);
  return {
    short: draw[0]!,
    long: draw[1]!,
    logo: sample(t, CHECK_TO_K)[0]!,
    word: sample(wordTime(t), DAILY.place)[0]!,
  };
}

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
  button: { top: 612, width: 176, height: 50 },
  replayGap: 18,
  /** Tepi bergelombang tirai keluar, lebar gelombang dalam satuan bingkai. */
  exitWave: { reach: 42, width: 7 },
} as const;
