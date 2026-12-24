import { points, track, type Bezier, type Key } from './splashTimeline.ts';

const EASE_FALL: Bezier = [0.55, 0, 1, 0.45];
const EASE_RISE: Bezier = [0, 0.55, 0.45, 1];
const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_PLACE: Bezier = [0.5, 0, 0.2, 1];
const EASE_POP: Bezier = [0.2, 0.9, 0.3, 1];
const EASE_EXIT: Bezier = [0.4, 0, 0.8, 0.4];
const EASE_LIFT: Bezier = [0.65, 0, 0.25, 1];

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
  exitRadius: 132,
  /** Jeda bayangan jejak di belakang kartu, detik. */
  ghostLag: 0.06,
} as const;

export const DAILY_WORD_START = 1.55;
const EXIT_AT = 2.35;

function letter(start: number): Key[] {
  return track(start, 0.4, [
    [0, [0, 0.35, 0.8, 0.15], EASE_POP],
    [24, [1, 0.04, 0.86, 1.2], EASE_SETTLE],
    [56, [1, 0, 1.08, 0.9], EASE_SETTLE],
    [80, [1, 0, 0.98, 1.03], EASE_SETTLE],
    [100, [1, 0, 1, 1]],
  ]);
}

export const DAILY = {
  total: 2.95,
  settled: 2.3,
  reveal: EXIT_AT,
  darkUntil: 2.65,
  /** [jarak dasar kartu dari lantai, skalaX, skalaY, miring derajat] */
  card: points([
    [0, [-640, 1, 1, 0]],
    [0.06, [-640, 1, 1, 0], EASE_FALL],
    [0.2, [-174, 0.92, 1.14, -4], EASE_FALL],
    [0.42, [0, 1.22, 0.78, 0], EASE_RISE],
    [0.6, [-216, 0.94, 1.1, 3], EASE_FALL],
    [0.8, [0, 1.08, 0.93, 0], EASE_SETTLE],
    [0.92, [0, 0.98, 1.02, -1.5], EASE_SETTLE],
    [1.05, [0, 1, 1, 0]],
  ]),
  /** [opacity] jejak di belakang kartu selama melayang. */
  ghost: points([
    [0, [0]],
    [0.1, [0.22]],
    [0.34, [0.22]],
    [0.42, [0]],
    [0.52, [0.2]],
    [0.72, [0]],
  ]),
  speed: points([
    [0, [0]],
    [0.12, [0.35]],
    [0.3, [0.35]],
    [0.4, [0]],
  ]),
  /** [lebar, opacity] bayangan lantai. */
  shadow: points([
    [0.06, [60, 0]],
    [0.2, [114, 0.25]],
    [0.42, [288, 0.5]],
    [0.6, [162, 0.28]],
    [0.8, [234, 0.4]],
    [1.05, [198, 0.35]],
    [1.15, [198, 0.35]],
    [1.45, [198, 0]],
  ]),
  /** [opacity, sebaran] debu saat mendarat pertama. */
  dust: points([
    [0, [0, 0]],
    [0.41, [0, 0]],
    [0.44, [0.5, 4]],
    [0.66, [0, 22]],
  ]),
  /** [geser Y satuan bingkai, opacity] cincin: melentur, klik, lalu terlepas naik. */
  rings: points([
    [0.42, [0, 1]],
    [0.47, [10, 1]],
    [0.56, [-4, 1]],
    [0.64, [0, 1]],
    [0.8, [0, 1]],
    [0.84, [7, 1]],
    [0.92, [0, 1]],
    [1.15, [0, 1], EASE_SHRINK],
    [1.45, [-42, 0]],
  ]),
  /** [skala] huruf K distempel. */
  stamp: points([
    [0.8, [1]],
    [0.86, [1.12], EASE_SETTLE],
    [1.0, [1]],
  ]),
  /** [skala, opacity] kartu memudar saat hanya huruf K yang tersisa. */
  cardOut: points([
    [1.15, [1, 1], EASE_SHRINK],
    [1.45, [0.8, 0]],
  ]),
  /** [opacity] huruf K kuning menggantikan K hijau. */
  yellow: points([
    [1.15, [0]],
    [1.4, [1]],
  ]),
  /** [0 = di tengah kartu, 1 = di tempatnya dalam kata] */
  place: points([
    [1.45, [0], EASE_PLACE],
    [1.85, [1]],
  ]),
  letters: [0, 1, 2, 3].map((i) => letter(DAILY_WORD_START + 0.06 * i)),
  /** [skala] seluruh kata membesar lalu mengendap. */
  grow: points([
    [2.0, [1], EASE_SETTLE],
    [2.2, [1.12], EASE_SETTLE],
    [2.32, [1.1]],
  ]),
  /** [0..1] halaman hijau terangkat. */
  lift: track(EXIT_AT, 0.55, [
    [0, [0], EASE_LIFT],
    [100, [1]],
  ]),
  /** [opacity, skala tambahan, bagian dari jarak angkat] */
  wordOut: points([
    [EXIT_AT, [1, 1, 0], EASE_EXIT],
    [EXIT_AT + 0.45, [0, 1.27, 0.4]],
  ]),
  /** [opacity] tabir tipis di atas Beranda yang memudar. */
  veil: points([
    [2.45, [0.4]],
    [2.9, [0]],
  ]),
} as const;
