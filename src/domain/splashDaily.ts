/**
 * Garis waktu splash buka harian (papan G, design-refs/splash/Daily.dc.html), disempurnakan.
 * 1. Layar gelap: K penggaris kuning dirakit besar di tengah (batang naik, lengan terbuka dari engsel).
 * 2. Titik merah jatuh, memantul dua kali (pipih saat mendarat, memanjang saat naik), cincin kejut melebar.
 * 3. Titik itu menjadi pusat lingkaran krem yang membesar menggusur latar gelap; K menjadi hitam.
 * 4. K mengecil ke ukuran kata dan bergeser ke kiri, lalu huruf A W A L muncul satu per satu
 *    dengan efek penyet (memanjang lalu menekan) dari garis dasar.
 * 5. Penutup: lingkaran bergaris tinta membesar dari tengah menyingkap beranda.
 */
import { points, track, type Bezier, type Frame, type Key } from './splashTimeline.ts';

const EASE_OUT: Bezier = [0.15, 0.6, 0.25, 1];
const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];
const EASE_FALL: Bezier = [0.55, 0, 1, 0.45];
const EASE_RISE: Bezier = [0, 0.55, 0.45, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_PLACE: Bezier = [0.5, 0, 0.2, 1];
const EASE_POP: Bezier = [0.2, 0.9, 0.3, 1];
const EASE_SPREAD: Bezier = [0.55, 0, 0.2, 1];
const EASE_WORD_OUT: Bezier = [0.4, 0, 0.2, 1];
const EASE_REVEAL: Bezier = [0.65, 0, 0.25, 1];

/** Ukuran dan posisi dalam satuan bingkai 390x844. */
export const DAILY_LAYOUT = {
  fontSize: 64,
  /** Titik tengah huruf kapital wordmark, juga pusat lingkaran penutup. */
  wordCenterY: 384,
  ringStroke: 2,
  /** Skala K saat dirakit di layar gelap, sebelum mengecil ke ukuran kata. */
  kStage: 2.4,
  /**
   * Metrik Bricolage Grotesque 800 dari tabel font (per 1 em): tinggi kapital (OS/2 sCapHeight
   * 660/1000) dan ascender (hhea 930/1000). capHeight dari onTextLayout Android tidak dapat dipercaya.
   */
  capRatio: 0.66,
  ascentRatio: 0.93,
  descentRatio: 0.27,
} as const;

/**
 * Simbol K penggaris termasuk garis tepinya (tebal 22, jadi menjorok 11 ke luar): siluet sama dengan
 * logo resmi. viewBox "190 190 630 621" dimulai di (x0, y0); tinggi batang dengan tepi = 602 = tinggi
 * K yang disejajarkan dengan huruf kapital. Badan K (batang sampai kaki kanan) mulai di x=199 dan
 * berakhir di x=731; titik merah di kanan tidak dihitung ke lebar, supaya jarak ke huruf A rapat.
 */
export const K_MARK = {
  viewBox: '190 190 630 621',
  x0: 190,
  y0: 190,
  w: 630,
  h: 621,
  stem: 602,
  bodyLeft: 199 - 190,
  bodyW: 731 - 199,
} as const;

/** K logo lebih besar dari huruf AWAL (hierarki visual): kali tinggi huruf kapital, sejajar di garis dasar. */
export const K_BIG = 1.3;

/** Jarak K ke huruf A, dalam em (kira-kira sidebearing Bricolage Grotesque 800). */
export const K_GAP_EM = 0.05;

/**
 * Koreksi hasil ukur di Android (rekaman layar, tepi atas dan bawah huruf A/W/L vs K): garis dasar
 * teks sekitar 0,017 em lebih rendah dari hhea ascender, dan K perlu ±2% lebih tinggi agar
 * sama tinggi dengan huruf kapital. Tanpa ini K tampak naik dan lebih pendek dari AWAL.
 */
export const K_ALIGN = { shiftEm: 0.017, scale: 1.02 } as const;

/** Huruf AWAL, satu lapisan per huruf (urutan tampil). */
export const DAILY_WORD = ['A', 'W', 'A', 'L'] as const;

/** Satu huruf: [opacity, geser Y dalam em, skala X, skala Y]; muncul dari garis dasar, memanjang, lalu menekan. */
function letter(start: number): Key[] {
  return track(start, 0.46, [
    [0, [0, 0.35, 0.8, 0.15], EASE_POP],
    [24, [1, 0.04, 0.86, 1.2], EASE_SETTLE],
    [56, [1, 0, 1.08, 0.9], EASE_SETTLE],
    [80, [1, 0, 0.98, 1.03], EASE_SETTLE],
    [100, [1, 0, 1, 1]],
  ]);
}

/** Cincin kejut: tersembunyi sampai detik mulai, lalu melebar dan memudar: [opacity, skala]. */
function ping(start: number, dur: number, peak: number, scale: number): Key[] {
  const frames: Frame[] = [
    [0, [0, 0.6]],
    [start - 0.001, [0, 0.6], EASE_OUT],
    [start, [peak, 0.6], EASE_OUT],
    [start + dur, [0, scale]],
  ];
  return points(frames);
}

export const DAILY = {
  /** Detik lingkaran penutup selesai: splash dilepas. */
  total: 2.87,
  /** Waktu tampilan akhir dipakai saat animasi mati (HP ringan / reduce motion). */
  settled: 2.2,
  /** Detik lingkaran mulai menyingkap aplikasi. */
  reveal: 2.32,
  /** Bilah status ikut gelap sampai lingkaran krem mencapai tepi atas. */
  darkUntil: 1.3,
  /** Batang K naik dari bawah: [opacity, geser Y dalam tinggi K]. */
  stem: track(0.08, 0.38, [
    [0, [0, 0.28], EASE_OUT],
    [100, [1, 0]],
  ]),
  /** Lengan K tumbuh dari sambungan di batang, membesar sedikit lalu pas: [opacity, skala]. */
  arms: track(0.3, 0.45, [
    [0, [0, 0.15], EASE_OUT],
    [55, [1, 1.06], EASE_SETTLE],
    [80, [1, 0.99], EASE_SETTLE],
    [100, [1, 1]],
  ]),
  /**
   * Titik merah jatuh dan memantul dua kali: [geser Y dalam tinggi K, skala X, skala Y].
   * Pipih saat mendarat, memanjang saat naik. Poros skala di dasar titik.
   */
  dotDrop: track(0.6, 0.5, [
    [0, [-3, 0.9, 1.15], EASE_FALL],
    [28, [0, 1.28, 0.74], EASE_RISE],
    [42, [-0.22, 0.92, 1.12], EASE_FALL],
    [60, [0, 1.16, 0.84], EASE_RISE],
    [72, [-0.05, 0.97, 1.03], EASE_FALL],
    [82, [0, 1, 1]],
    [100, [0, 1, 1]],
  ]),
  /** Titik merah: muncul saat jatuh, menggembung lalu hilang saat lingkaran krem lahir darinya: [skala, opacity]. */
  dot: track(0.6, 0.5, [
    [0, [1, 0]],
    [6, [1, 1]],
    [82, [1, 1], EASE_SHRINK],
    [100, [1.7, 0]],
  ]),
  /** Dua cincin kejut di tempat titik mendarat: [opacity, skala]. */
  pings: [ping(0.74, 0.55, 0.9, 3.2), ping(0.9, 0.45, 0.6, 2.2)],
  /** Lubang krem di latar gelap, tumbuh dari titik merah, 0..1 dari jari-jari penuh layar. */
  darkHole: track(0.98, 0.6, [
    [0, [0], EASE_SPREAD],
    [100, [1]],
  ]),
  /** Lapisan K hitam di atas K kuning (warna isi kuning ke hitam), selaras dengan lingkaran krem. */
  inkFill: points([
    [1.14, [0]],
    [1.42, [1]],
  ]),
  /** K: [skala, geser ke kiri 0..1 dari setengah lebar AWAL]. Besar di tengah, lalu mengecil dan bergeser. */
  kPlace: track(0, 1.7, [
    [0, [DAILY_LAYOUT.kStage, 1]],
    [65, [DAILY_LAYOUT.kStage, 1], EASE_PLACE],
    [88, [0.95, -0.05], EASE_SETTLE],
    [100, [1, 0]],
  ]),
  /** Huruf AWAL satu per satu, jeda 60 ms. */
  letters: [0, 1, 2, 3].map((i) => letter(1.5 + 0.06 * i)),
  /** Wordmark memudar sebelum lingkaran membesar (tanpa skala, agar huruf tetap tajam): [opacity]. */
  wordOut: track(2.3, 0.22, [
    [0, [1], EASE_WORD_OUT],
    [100, [0]],
  ]),
  /** Jari-jari lubang dan cincin, 0..1 dari jari-jari penuh layar. */
  hole: track(2.32, 0.55, [
    [0, [0], EASE_REVEAL],
    [100, [1]],
  ]),
  /** Opacity cincin tinta. */
  ring: track(2.32, 0.55, [
    [0, [1], EASE_REVEAL],
    [88, [1], EASE_REVEAL],
    [100, [0]],
  ]),
} as const;
