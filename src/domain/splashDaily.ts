import { EASE_LINEAR, points, sample, seg, track, type Bezier, type Key } from './splashTimeline.ts';

const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];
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
  /** Lantai tempat dasar kartu berhenti. */
  floor: 551.5,
  /** Garis laju di belakang kartu: geser dari tengah kartu dan panjang terhadap yang terpanjang. */
  speed: { x: [-62, 6, 60], reach: [0.7, 1, 0.82], width: 5, length: 118, gap: 8 },
  /** Tebal kartu dan huruf K saat dilihat tepat dari samping. */
  edge: 11,
  /** Sisa halaman di bawah layar sebelum ditarik. */
  overhang: 40,
  /** Tepi bawah halaman hijau saat berhenti: setinggi kepala hijau Beranda. */
  restBottom: 233,
  /** Tinggi perut tepi bawah yang tertinggal selama halaman ditarik. */
  bulge: 74,
} as const;

/** Kartu jongkok, melompat sambil berputar, lalu mendarat sebagai huruf K. */
const CROUCH_AT = 0.98;
const TAKE_OFF = 1.09;
const K_LANDS = 1.46;
const EXIT_AT = 2.3;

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
// Kartu jatuh seperti benda berbobot: satu gravitasi untuk jatuh dan pantulannya. Jatuhnya miring,
// jadi sudut kiri kena lantai lebih dulu, terpelanting ke sudut kanan, lalu bergoyang sampai diam.

const DROP = 565;
const FALL_TIME = 0.38;
const GRAVITY = (2 * DROP) / (FALL_TIME * FALL_TIME);
/** Lama kartu menekan lantai sebelum melenting. */
const TOUCH = 0.05;
const BOUNCE = 62;
const BOUNCE_TIME = 2 * Math.sqrt((2 * BOUNCE) / GRAVITY);
const LAND_1 = FALL_TIME;
const LAND_2 = LAND_1 + TOUCH + BOUNCE_TIME;
const TILT_1 = -12;
const TILT_2 = 7;
/** Setengah lebar dan jari-jari sudut kartu, satuan bingkai. */
const HALF = 106;
const CORNER = 49;

/** Gepeng sesaat lalu bergetar sampai diam; 0 sebelum mendarat. */
function squash(since: number, depth: number): number {
  'worklet';
  if (since <= 0 || since > 0.6) return 0;
  const d = Math.max(0, since - 0.035);
  return depth * seg(since, [0, 0.035]) * Math.exp(-12 * d) * Math.cos(20 * d);
}

/** [jarak dasar kartu dari lantai, skalaX, skalaY, miring derajat, laju 0..1] */
export function dailyCard(t: number): [number, number, number, number, number] {
  'worklet';
  let y = 0;
  let speed = 0;
  let tilt = 0;
  if (t < LAND_1) {
    const f = Math.max(0, t);
    y = -DROP + (GRAVITY * f * f) / 2;
    speed = f / FALL_TIME;
    tilt = -5 + ((TILT_1 + 5) * f) / FALL_TIME;
  } else if (t < LAND_1 + TOUCH) {
    tilt = TILT_1;
  } else if (t < LAND_2) {
    const f = t - LAND_1 - TOUCH;
    y = (-GRAVITY * f * (BOUNCE_TIME - f)) / 2;
    speed = Math.abs(BOUNCE_TIME / 2 - f) / FALL_TIME;
    tilt = TILT_1 + ((TILT_2 - TILT_1) * f) / BOUNCE_TIME;
  } else {
    const d = t - LAND_2;
    tilt = TILT_2 * Math.exp(-7 * d) * Math.cos(15 * d) * (1 - seg(d, [0.2, 0.09]));
  }
  // Kartu miring bertumpu pada sudut bulatnya, jadi tengah dasarnya terangkat dari lantai.
  const angle = (Math.abs(tilt) * Math.PI) / 180;
  y -= (HALF - CORNER) * Math.sin(angle) + CORNER * (1 - Math.cos(angle));
  const tall = 1 + 0.12 * speed - squash(t - LAND_1, 0.26) - squash(t - LAND_2, 0.1);
  return [y, 1 - (tall - 1) * 0.85, tall, tilt, speed];
}

/** Gantungan terlonjak karena lembam saat kartu berhenti mendadak: geser Y satuan bingkai. */
export function dailyRings(t: number): number {
  'worklet';
  let y = 0;
  for (const [at, height] of [[LAND_1, 17], [LAND_2, 7]] as const) {
    const d = t - at;
    if (d <= 0 || d >= 0.24) continue;
    y += d < 0.17 ? -height * Math.sin((d / 0.17) * Math.PI) : height * 0.25 * Math.sin(((d - 0.17) / 0.07) * Math.PI);
  }
  return y;
}

/** Butir debu yang terpental dari sudut kartu: saat, titik asal, laju mendatar dan tegak, jari-jari. */
export const DAILY_DUST = [
  ...[-1, -0.62, -0.28, 0.1, 0.45, 0.85].map((side, i) => ({
    at: LAND_1, x: 142, vx: side * 270 - 40, vy: -(190 + 80 * ((i * 2) % 3)), r: 3 + ((i * 2) % 3),
  })),
  ...[-0.5, 0.15, 0.6, 1].map((side, i) => ({
    at: LAND_2, x: 248, vx: side * 170 + 25, vy: -(110 + 45 * (i % 2)), r: 2.5 + (i % 2),
  })),
];
const DUST_TIME = 0.42;

/** [geser X, geser Y, skala, opacity] satu butir debu. */
export function dailyDust(index: number, t: number): [number, number, number, number] {
  'worklet';
  const grain = DAILY_DUST[index]!;
  const d = t - grain.at;
  if (d <= 0 || d >= DUST_TIME) return [0, 0, 0, 0];
  const left = 1 - d / DUST_TIME;
  return [grain.vx * d, Math.min(0, grain.vy * d + 700 * d * d), 0.4 + 0.6 * left, 0.75 * left];
}

/** [skala tegak] ancang-ancang: jongkok, lalu meregang saat lepas dari lantai. */
const CROUCH = points([
  [CROUCH_AT, [1], EASE_SETTLE],
  [CROUCH_AT + 0.07, [0.84], EASE_POP],
  [TAKE_OFF, [1.1], EASE_SETTLE],
  [TAKE_OFF + 0.12, [1]],
]);
const LEAP_HEIGHT = 88;

export interface DailyFlip {
  /** Perjalanan dari tengah kartu (0) ke tempat K dalam kata (1). */
  p: number;
  /** Tambahan tinggi lompatan, satuan bingkai (minus = naik). */
  rise: number;
  /** true = sisi kartu, false = sisi baliknya, yaitu huruf K. */
  front: boolean;
  /** Lebar yang terlihat selama berputar: 1 menghadap penuh, 0 tepat menyamping. */
  face: number;
  lean: number;
  tall: number;
}

/**
 * Kartu dan huruf K adalah dua sisi satu keping: melompat setengah putaran, bertukar sisi saat tepat
 * menyamping. Laju mendatar dan putarnya tetap, tingginya parabola, seperti benda yang dilempar.
 */
export function dailyFlip(t: number): DailyFlip {
  'worklet';
  const p = seg(t, [TAKE_OFF, K_LANDS - TAKE_OFF]);
  return {
    p,
    rise: -4 * LEAP_HEIGHT * p * (1 - p),
    front: p < 0.5,
    face: Math.abs(Math.cos(Math.PI * p)),
    lean: -10 * Math.sin(Math.PI * p),
    tall: sample(t, CROUCH)[0]! - squash(t - K_LANDS, 0.24),
  };
}

export const DAILY = {
  total: EXIT_AT + 0.9,
  settled: EXIT_AT - 0.05,
  reveal: EXIT_AT,
  /** Halaman hijau berhenti di kepala Beranda, jadi status bar tetap terang. */
  darkUntil: EXIT_AT + 0.9,
  landed: LAND_1,
  flipAt: CROUCH_AT,
  /** Huruf A, W, A, L terlempar bergiliran oleh hentakan K. */
  letters: [0, 1, 2, 3].map((i) => letter(K_LANDS + 0.02 + 0.05 * i)),
  /** [skala] seluruh kata membesar lalu mengendap. */
  grow: points([
    [1.88, [1], EASE_SETTLE],
    [2.1, [1.12], EASE_SETTLE],
    [2.24, [1.1]],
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
  /** Bilah status ikut berganti ke warna kepala Beranda saat halaman terangkat. */
  barAt: EXIT_AT + 0.44,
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
  dropTime: 0.6,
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
  const gone = seg(t, [TAKE_OFF, 0.16]);
  return [((70 + 128 * close) * card[1] + 20 * close) * (1 - 0.5 * gone), 0.42 * close * (1 - gone)];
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

// ---------------------------------------------------------------------------
// Isi sapaan jatuh ke kepala Beranda: makin cepat, berhenti tepat di tempatnya, lalu memantul kecil.

const ROW_STAGGER = 0.075;
const ROW_FALL = 0.25;
/** Percepatan dalam tinggi kepala Beranda per detik kuadrat. */
const ROW_GRAVITY = 2 / (ROW_FALL * ROW_FALL);
const ROW_HOPS = [0.062, 0.012].map((height) => 2 * Math.sqrt((2 * height) / ROW_GRAVITY));

/** Turunnya satu baris isi sapaan: -1 = di atas layar, 0 = di tempatnya. */
export function dailyDrop(order: number, since: number): number {
  'worklet';
  let f = since - order * ROW_STAGGER;
  if (f <= 0) return -1;
  if (f < ROW_FALL) return -1 + (ROW_GRAVITY * f * f) / 2;
  f -= ROW_FALL;
  for (const length of ROW_HOPS) {
    if (f < length) return (-ROW_GRAVITY * f * (length - f)) / 2;
    f -= length;
  }
  return 0;
}

/** Dorongan tiap baris yang mendarat ke bagian bawah Beranda, satuan bingkai. */
export function dailyPush(since: number): number {
  let push = 0;
  [8, 5, 3].forEach((depth, order) => {
    const d = since - order * ROW_STAGGER - ROW_FALL;
    if (d > 0) push += depth * Math.exp(-11 * d) * Math.sin(Math.min(d * 17, Math.PI * 2));
  });
  return push;
}
