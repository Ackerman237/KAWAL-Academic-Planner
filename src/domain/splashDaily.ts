import { EASE_LINEAR, points, sample, seg, track, type Bezier, type Key } from './splashTimeline.ts';

const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_PLACE: Bezier = [0.5, 0, 0.2, 1];
const EASE_POP: Bezier = [0.2, 0.9, 0.3, 1];
const EASE_LIFT: Bezier = [0.6, 0, 0.15, 1];

/** Ukuran dalam satuan bingkai 390 x 844, dari storyboard 22:6109 (digambar 1/3). */
export const DAILY_LAYOUT = {
  logoWidth: 212,
  logoLeft: 89,
  logoTop: 311,
  wordSize: 90,
  wordCenterY: 399,
  shadow: { centerY: 556, height: 21 },
  dust: { y: 534, left: 54, right: 336, width: 24, height: 12, stroke: 1.5 },
  speed: { x: [114, 204, 294], y: [36, 54, 72], width: 4, height: 54 },
  /** Sisa halaman di bawah layar sebelum ditarik. */
  overhang: 40,
  /** Tepi bawah halaman hijau saat berhenti: setinggi kepala hijau Beranda. */
  restBottom: 233,
  /** Tinggi perut tepi bawah yang tertinggal selama halaman ditarik. */
  bulge: 74,
  /** Jeda bayangan jejak di belakang kartu, detik. */
  ghostLag: 0.06,
} as const;

export const DAILY_WORD_START = 1.76;
const EXIT_AT = 2.5;

function letter(start: number): Key[] {
  return track(start, 0.4, [
    [0, [0, 0.35, 0.8, 0.15], EASE_POP],
    [24, [1, 0.04, 0.86, 1.2], EASE_SETTLE],
    [56, [1, 0, 1.08, 0.9], EASE_SETTLE],
    [80, [1, 0, 0.98, 1.03], EASE_SETTLE],
    [100, [1, 0, 1, 1]],
  ]);
}

// ---------------------------------------------------------------------------
// Kartu jatuh seperti benda berbobot: satu gravitasi untuk jatuh dan semua pantulan.

const DROP = 640;
const FALL_FROM = 0.06;
const FALL_TIME = 0.4;
const GRAVITY = (2 * DROP) / (FALL_TIME * FALL_TIME);
/** Lama kartu menekan lantai sebelum melenting. */
const TOUCH = 0.06;
const hop = (height: number) => 2 * Math.sqrt((2 * height) / GRAVITY);
const HOPS = [130, 18] as const;
const LAND_1 = FALL_FROM + FALL_TIME;
const LAND_2 = LAND_1 + TOUCH + hop(HOPS[0]);
const LAND_3 = LAND_2 + TOUCH + hop(HOPS[1]);
const LANDINGS = [
  { at: LAND_1, squash: 0.24 },
  { at: LAND_2, squash: 0.11 },
  { at: LAND_3, squash: 0.03 },
] as const;

/** [jarak dasar kartu dari lantai, skalaX, skalaY, miring derajat] */
export function dailyCard(t: number): [number, number, number, number] {
  'worklet';
  let y = -DROP;
  let speed = 0;
  let tilt = 0;
  if (t < LAND_1) {
    const f = Math.max(0, t - FALL_FROM);
    y = -DROP + (GRAVITY * f * f) / 2;
    speed = GRAVITY * f;
    tilt = -5 * Math.sin((f / FALL_TIME) * Math.PI);
  } else {
    y = 0;
    for (let i = 0; i < 2; i++) {
      const length = LANDINGS[i + 1]!.at - LANDINGS[i]!.at - TOUCH;
      const f = t - LANDINGS[i]!.at - TOUCH;
      if (f <= 0 || f >= length) continue;
      y = (-GRAVITY * f * (length - f)) / 2;
      speed = GRAVITY * Math.abs(length / 2 - f);
      tilt = (i === 0 ? 4 : -1.2) * Math.sin((f / length) * Math.PI);
    }
  }
  // Memanjang saat melaju, gepeng saat menekan lantai, lalu bergetar sampai diam.
  let tall = 1 + (0.13 * speed) / (GRAVITY * FALL_TIME);
  for (const land of LANDINGS) {
    const d = t - land.at;
    if (d <= 0 || d > 0.5) continue;
    tall -= land.squash * seg(d, [0, 0.035]) * Math.exp(-11 * Math.max(0, d - 0.035)) * Math.cos(21 * Math.max(0, d - 0.035));
  }
  return [y, 1 - (tall - 1) * 0.85, tall, tilt];
}

export const DAILY = {
  total: 3.4,
  settled: 2.45,
  reveal: EXIT_AT,
  /** Halaman hijau berhenti di kepala Beranda, jadi status bar tetap terang. */
  darkUntil: 3.4,
  /** [opacity] jejak di belakang kartu selama melayang. */
  ghost: points([
    [0, [0]],
    [0.12, [0.22]],
    [0.34, [0.2]],
    [0.46, [0]],
  ]),
  speed: points([
    [0, [0]],
    [0.12, [0.35]],
    [0.3, [0.35]],
    [0.4, [0]],
  ]),
  /** [opacity, sebaran] debu saat mendarat pertama. */
  dust: points([
    [0, [0, 0]],
    [LAND_1, [0, 0], EASE_POP],
    [LAND_1 + 0.05, [0.5, 6], EASE_POP],
    [LAND_1 + 0.36, [0, 30]],
  ]),
  /** [geser Y satuan bingkai] cincin melentur lalu klik saat kartu mendarat. */
  rings: points([
    [LAND_1, [0]],
    [LAND_1 + 0.05, [10]],
    [LAND_1 + 0.15, [-5]],
    [LAND_1 + 0.26, [0]],
    [LAND_2, [0]],
    [LAND_2 + 0.05, [6]],
    [LAND_2 + 0.15, [-1.5]],
    [LAND_2 + 0.24, [0]],
  ]),
  /** [skala] huruf K distempel. */
  stamp: points([
    [LAND_2, [1]],
    [LAND_2 + 0.07, [1.12], EASE_SETTLE],
    [LAND_2 + 0.24, [1]],
  ]),
  /** [skala] kartu beserta gantungannya mengecil ke balik huruf K, yang tersingkap jadi kuning. */
  swallow: points([
    [1.24, [1]],
    [1.33, [1.05], EASE_SHRINK],
    [1.58, [0]],
  ]),
  /** [0 = di tengah kartu, 1 = di tempatnya dalam kata] */
  place: points([
    [1.54, [0], EASE_PLACE],
    [1.9, [1]],
  ]),
  letters: [0, 1, 2, 3].map((i) => letter(DAILY_WORD_START + 0.06 * i)),
  /** [skala] seluruh kata membesar lalu mengendap. */
  grow: points([
    [2.08, [1], EASE_SETTLE],
    [2.3, [1.12], EASE_SETTLE],
    [2.44, [1.1]],
  ]),
  /** [geser, regang] satu huruf: jongkok sebentar, lalu melesat ke atas. */
  leap: points([
    [EXIT_AT, [0, 1], EASE_SETTLE],
    [EXIT_AT + 0.13, [9, 0.84], [0.45, 0, 0.9, 0.55]],
    [EXIT_AT + 0.27, [-120, 1.22], EASE_LINEAR],
    [EXIT_AT + 0.42, [-620, 1.3]],
  ]),
  /** [0..1] halaman hijau ditarik huruf-huruf itu sampai setinggi kepala Beranda. */
  lift: points([
    [EXIT_AT + 0.16, [0], EASE_LIFT],
    [EXIT_AT + 0.76, [1]],
  ]),
  /** [opacity] halaman menyatu dengan kepala Beranda (warnanya sama, isinya belum turun). */
  merge: points([
    [EXIT_AT + 0.68, [1]],
    [EXIT_AT + 0.76, [0]],
  ]),
  /** [0..1] buka pertama: halaman hijau menyusut jadi garis langkah pertama onboarding. */
  tuck: points([
    [EXIT_AT, [0], EASE_PLACE],
    [EXIT_AT + 0.72, [1]],
  ]),
  /** Isi sapaan mulai turun, dan lamanya sampai semua barisnya diam. */
  dropAt: EXIT_AT + 0.68,
  dropTime: 0.85,
  /** [opacity] tabir tipis di atas Beranda yang memudar. */
  veil: points([
    [EXIT_AT + 0.2, [0.5]],
    [EXIT_AT + 0.75, [0]],
  ]),
} as const;

/** [lebar, opacity] bayangan lantai: melebar dan pekat saat kartu mendekat. */
export function dailyShadow(t: number): [number, number] {
  'worklet';
  const card = dailyCard(t);
  const close = Math.max(0, 1 + card[0] / 420);
  const gone = seg(t, [DAILY.swallow[0]!.t, 0.3]);
  return [(70 + 128 * close) * card[1] + 20 * close, 0.42 * close * (1 - gone)];
}

/** Lompatan keluar huruf ke-`index` (0..4): [geser dalam satuan bingkai, skalaX, skalaY]. */
export function dailyLeap(index: number, t: number): [number, number, number] {
  'worklet';
  const v = sample(t - index * 0.045, DAILY.leap);
  return [v[0]!, 1 - (v[1]! - 1) * 0.7, v[1]!];
}

/** Perut tepi bawah halaman, 0..1: tertinggal saat ditarik, habis saat berhenti. */
export function dailyBulge(t: number): number {
  'worklet';
  const q = seg(t, [DAILY.lift[0]!.t, 0.52]);
  return Math.sin(Math.PI * Math.pow(q, 0.75));
}

const DROP_STAGGER = 0.08;
/** Turunnya satu baris isi sapaan: -1 = di atas layar, 0 = di tempatnya, sedikit membal. */
export function dailyDrop(order: number, since: number): number {
  'worklet';
  const q = (since - order * DROP_STAGGER) / (DAILY.dropTime - 2 * DROP_STAGGER);
  if (q <= 0) return -1;
  if (q >= 1) return 0;
  return -Math.exp(-6.5 * q) * Math.cos(6.5 * q) * (1 - q * q * q);
}