/**
 * Garis waktu cerita pertama kali buka (papan E, design-refs/splash/Story.dc.html), ±8,3 detik.
 * 1. "Deadline menumpuk?": empat kartu tugas jatuh berantakan.
 * 2. "Jadwal bentrok?": dua jadwal bertabrakan, lencana BENTROK bergetar.
 * 3. "Tenang, biar KAWAL yang jaga.": penggaris jatuh jadi garis waktu, kartu tersusun rapi.
 * 4. Kartu terserap, penggaris menjadi batang K, emblem dirakit, KAWAL + tagline, sapuan balok.
 * Nilai jarak dalam satuan bingkai 390x844, nilai emblem dalam satuan viewBox emblem.
 */
import { EASE_OUT_CSS, track, type Bezier, type Key } from './splashTimeline.ts';

/** Adegan 1 sampai 3 dipadatkan ke 70%; bagian emblem sampai penutup digeser maju sebesar selisihnya. */
const F = 0.7;
const SHIFT = 7.0 * (1 - F);
const pre = (x: number): number => x * F;
const post = (x: number): number => x - SHIFT;

const EASE_FALL: Bezier = [0.55, 0, 1, 0.45];
const EASE_RISE: Bezier = [0, 0.55, 0.45, 1];
const EASE_SPRING: Bezier = [0.34, 1.5, 0.5, 1];
const EASE_SUCK: Bezier = [0.6, 0, 0.8, 0.4];
const EASE_MORPH: Bezier = [0.7, 0, 0.2, 1];
const EASE_GROW: Bezier = [0.34, 1.3, 0.64, 1];
const EASE_STAMP: Bezier = [0.2, 0.9, 0.3, 1.25];
const EASE_LETTER: Bezier = [0.16, 1, 0.3, 1];
const EASE_WORD: Bezier = [0.2, 0.8, 0.3, 1];
const EASE_BAND: Bezier = [0.76, 0, 0.24, 1];

/** Judul adegan: [opacity, geser Y]. */
function caption(start: number, dur: number): Key[] {
  return track(pre(start), dur * F, [
    [0, [0, 14]],
    [15, [1, 0]],
    [85, [1, 0]],
    [100, [0, -10]],
  ]);
}

/** Kartu tugas: [opacity, geser X, geser Y, rotasi, skala]. Jatuh berantakan, rapi, lalu terserap. */
function card(delay: number, mx: number, my: number, mr: number): Key[] {
  return track(pre(delay), 6.2 * F, [
    [0, [0, mx, my - 700, mr, 1], EASE_FALL],
    [9, [1, mx, my, mr, 1], EASE_RISE],
    [11.5, [1, mx, my - 14, mr, 1]],
    [14, [1, mx, my, mr, 1], EASE_SPRING],
    [62, [1, mx, my, mr, 1], EASE_SPRING],
    [72, [1, 0, 0, 0, 1], EASE_SUCK],
    [88, [1, 0, 0, 0, 1], EASE_SUCK],
    [100, [0, -70, 0, 0, 0.4]],
  ]);
}

/** Jadwal bentrok: [opacity, geser X, geser Y, garis merah 0..1, skala]. dir -1 dari kiri, 1 dari kanan. */
function clashBlock(dir: -1 | 1, endX: number): Key[] {
  return track(0, 6.2 * F, [
    [0, [0, 260 * dir, 0, 1, 1]],
    [35.5, [0, 260 * dir, 0, 1, 1], EASE_FALL],
    [46, [1, -42 * dir, 0, 1, 1], EASE_RISE],
    [49, [1, -28 * dir, 0, 1, 1], EASE_SPRING],
    [62, [1, -28 * dir, 0, 1, 1], EASE_SPRING],
    [72, [1, 0, 0, 0, 1], EASE_SUCK],
    [88, [1, 0, 0, 0, 1], EASE_SUCK],
    [100, [0, endX, -200, 0, 0.4]],
  ]);
}

/** Huruf KAWAL naik bersih satu per satu, tanpa putar dan tanpa skala agar bentuk huruf tetap tajam: [opacity, geser Y, rotasi, skala]. */
function letter(delay: number): Key[] {
  return track(delay, 0.55, [
    [0, [0, 24, 0, 1], EASE_LETTER],
    [100, [1, 0, 0, 1]],
  ]);
}

/** Kata tagline: [opacity, geser Y]. */
function word(delay: number): Key[] {
  return track(delay, 0.45, [
    [0, [0, 10], EASE_WORD],
    [100, [1, 0]],
  ]);
}

/** Balok penutup: [geser Y dalam tinggi layar, skewY derajat]. */
function band(start: number): Key[] {
  return track(start, 0.95, [
    [0, [1.05, 3], EASE_BAND],
    [45, [0, 0], EASE_BAND],
    [58, [0, 0], EASE_BAND],
    [100, [-1.05, -2]],
  ]);
}

const LETTER_COUNT = 5;

export const STORY = {
  total: post(10.39),
  settled: post(9.0),
  /** Balok sudah menutup: isi cerita disembunyikan dan layar di bawahnya boleh mulai animasi. */
  reveal: post(9.78),
  darkUntil: 0.15,
  /** Splash bawaan Android gelap; cerita memudar ke krem. */
  dark: track(0, 0.35, [
    [0, [1]],
    [100, [0]],
  ]),
  hint: track(0.8, 0.5, [
    [0, [0]],
    [100, [1]],
  ]),
  captions: [caption(0.25, 1.9), caption(2.25, 1.6), caption(3.95, 2.2)],
  cards: [
    card(0.2, -40, 40, -9),
    card(0.28, 10, 20, 7),
    card(0.36, -30, 0, -5),
    card(0.44, 0, -30, 10),
  ],
  blocks: [clashBlock(-1, -40), clashBlock(1, -200)],
  /** Lencana BENTROK: [opacity, skala, rotasi]. */
  clash: track(pre(2.85), 1.6 * F, [
    [0, [0, 0.6, 0]],
    [12, [1, 1.06, -3]],
    [20, [1, 1, 3]],
    [28, [1, 1, -2]],
    [36, [1, 1, 1.5]],
    [44, [1, 1, 0]],
    [70, [1, 1, 0]],
    [100, [0, 0.6, 0]],
  ]),
  rulerOpacity: track(pre(3.6), 3.4 * F, [
    [0, [0], EASE_FALL],
    [3, [1]],
    [77, [1]],
    [92, [1]],
    [100, [0]],
  ]),
  /** Penggaris: [geser X, geser Y, skala X, skala Y]. Jatuh, memantul, lalu menjadi batang K. */
  ruler: track(pre(3.6), 3.4 * F, [
    [0, [0, -500, 0.97, 1.03], EASE_FALL],
    [12, [0, 0, 1.03, 0.97], EASE_RISE],
    [18, [0, -18, 1, 1]],
    [24, [0, 0, 1, 1], EASE_MORPH],
    [77, [0, 0, 1, 1], EASE_MORPH],
    [92, [83.5, -110, 1.15, 0.5]],
    [100, [83.5, -110, 1.15, 0.5]],
  ]),
  stem: track(post(6.88), 0.12, [
    [0, [0]],
    [100, [1]],
  ]),
  /** Lengan K: [opacity, rotasi, skala], berayun dari engselnya. */
  arms: track(post(6.95), 0.7, [
    [0, [0, -90, 0.7]],
    [55, [1, 8, 1]],
    [78, [1, -3, 1]],
    [100, [1, 0, 1]],
  ]),
  /** Kotak biru: [skala, rotasi]. */
  base: track(post(7.0), 0.55, [
    [0, [0, -14], EASE_GROW],
    [100, [1, 0]],
  ]),
  /** Bayangan keras dicap: [opacity, geser X, geser Y] (satuan viewBox emblem). */
  shadow: track(post(7.45), 0.28, [
    [0, [0, -24, -24], EASE_STAMP],
    [1, [1, -23.5, -23.5], EASE_STAMP],
    [100, [1, 0, 0]],
  ]),
  dotOpacity: track(post(7.35), 1, [
    [0, [0], EASE_FALL],
    [6, [1]],
    [100, [1]],
  ]),
  /** Titik merah jatuh dan memantul: [geser Y, skala X, skala Y] (satuan viewBox emblem). */
  dot: track(post(7.35), 1, [
    [0, [-1500, 0.9, 1.12], EASE_FALL],
    [46, [0, 1, 1], EASE_OUT_CSS],
    [56, [0, 1.12, 0.88], EASE_RISE],
    [72, [-110, 0.97, 1.04], EASE_FALL],
    [84, [0, 1.05, 0.95]],
    [92, [-18, 1, 1]],
    [100, [0, 1, 1]],
  ]),
  /** Cincin alarm: [opacity, skala]. */
  ring: track(post(7.82), 0.9, [
    [0, [0, 0.8]],
    [15, [0.85, 1.1]],
    [100, [0, 3]],
  ]),
  letters: Array.from({ length: LETTER_COUNT }, (_, i) => letter(post(7.8) + 0.06 * i)),
  /** Jeda antar kata tagline mulai detik 8,25. */
  wordAt: (i: number): Key[] => word(post(8.25) + 0.05 * i),
  bands: [band(post(9.35)), band(post(9.44))],
} as const;

/** Posisi dalam satuan bingkai 390x844 (papan E). */
export const STORY_LAYOUT = {
  caption: { x: 24, top: 150, topLong: 130, size: 32, line: 35 },
  ruler: { x: 36, top: 300, w: 34, h: 304, ticks: [29, 109, 189, 269], tickW: 14 },
  cards: { x: 88, tops: [300, 380, 460, 540], w: 270, h: 64 },
  blocks: { xs: [40, 200], top: 640, w: 150, h: 64 },
  clash: { top: 604, w: 92, h: 28 },
  emblem: { x: 79, top: 226, size: 232, viewBox: '64 64 892 892', origin: 64, span: 892 },
  word: { top: 470, h: 72, size: 56, gap: 1 },
  tagline: { top: 556, size: 14.5, gap: 4 },
  hint: { top: 790, size: 12 },
} as const;
