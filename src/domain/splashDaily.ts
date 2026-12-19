/**
 * Garis waktu splash buka harian (papan G, design-refs/splash/Daily.dc.html).
 * Layar gelap, K penggaris kuning berputar masuk lalu membesar; titik merah menyusut hilang,
 * latar berubah krem dan K menjadi hitam tanpa berganti bentuk; AWAL melebar keluar dari K
 * sampai terbaca satu kata KAWAL (K tetap bentuk logo, hanya AWAL memakai font biasa). Penutup: lingkaran bergaris tinta membesar dari tengah menyingkap beranda.
 */
import { EASE_CSS, points, track, type Bezier } from './splashTimeline.ts';

const EASE_SPIN_IN: Bezier = [0.15, 0.6, 0.25, 1];
const EASE_GROW: Bezier = [0.7, 0, 0.2, 1];
const EASE_AWAL: Bezier = [0.2, 0.8, 0.2, 1];
const EASE_WORD_OUT: Bezier = [0.4, 0, 0.2, 1];
const EASE_REVEAL: Bezier = [0.65, 0, 0.25, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_FALL: Bezier = [0.55, 0, 1, 0.45];
const EASE_RISE: Bezier = [0, 0.55, 0.45, 1];
const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];

/** Ukuran dan posisi dalam satuan bingkai 390x844. */
export const DAILY_LAYOUT = {
  fontSize: 64,
  /** Titik tengah huruf kapital wordmark, juga pusat lingkaran penutup. */
  wordCenterY: 384,
  ringStroke: 2,
  /** Jarak kamera putaran 3D K. */
  perspective: 500,
  /**
   * Metrik Bricolage Grotesque 800 dari tabel font (per 1 em): tinggi kapital (OS/2 sCapHeight
   * 660/1000) dan ascender (hhea 930/1000). capHeight dari onTextLayout Android tidak dapat dipercaya.
   */
  capRatio: 0.66,
  ascentRatio: 0.93,
  descentRatio: 0.27,
} as const;

/**
 * Simbol K penggaris, viewBox "200 194 600 606": tinggi batang 580 = tinggi huruf kapital.
 * Badan K (batang sampai kaki kanan) mulai di x=210 dan berakhir di x=720; titik merah di kanan
 * tidak dihitung ke lebar, supaya jarak ke huruf A rapat dan rata setelah titik hilang.
 */
export const K_MARK = {
  viewBox: '200 194 600 606',
  w: 600,
  h: 606,
  stem: 580,
  bodyLeft: 210 - 200,
  bodyW: 720 - 210,
} as const;

/** Jarak K ke huruf A, dalam em (kira-kira sidebearing Bricolage Grotesque 800). */
export const K_GAP_EM = 0.05;

/**
 * Koreksi hasil ukur di Android (rekaman layar, tepi atas dan bawah huruf A/W/L vs K): garis dasar
 * teks sekitar 0,017 em lebih rendah dari hhea ascender, dan K perlu ±2% lebih tinggi agar
 * sama tinggi dengan huruf kapital. Tanpa ini K tampak naik dan lebih pendek dari AWAL.
 */
export const K_ALIGN = { shiftEm: 0.017, scale: 1.02 } as const;

export const DAILY = {
  /** Detik lingkaran penutup selesai: splash dilepas. */
  total: 2.6,
  /** Waktu tampilan akhir dipakai saat animasi mati (HP ringan / reduce motion). */
  settled: 1.75,
  /** Detik lingkaran mulai menyingkap aplikasi. */
  reveal: 2.05,
  /** Bilah status ikut gelap sampai latar mulai berubah krem. */
  darkUntil: 0.8,
  /** Opacity lapisan gelap. */
  dark: track(0, 1.06, [
    [0, [1]],
    [76, [1]],
    [100, [0]],
  ]),
  /** Batang K naik dari bawah: [opacity, geser Y dalam tinggi K]. */
  stem: track(0.1, 0.32, [
    [0, [0, 0.28], EASE_SPIN_IN],
    [100, [1, 0]],
  ]),
  /** Lengan K terbuka dari engselnya, melewati sedikit lalu tenang: [opacity, rotasi derajat]. */
  arms: track(0.3, 0.42, [
    [0, [0, -70], EASE_SPIN_IN],
    [65, [1, 6], EASE_SETTLE],
    [100, [1, 0]],
  ]),
  /** Titik merah jatuh dan memantul dua kali di bahu K: [geser Y dalam tinggi K]. */
  dotDrop: track(0.45, 0.6, [
    [0, [-4], EASE_FALL],
    [30, [0], EASE_RISE],
    [48, [-0.16], EASE_FALL],
    [62, [0], EASE_RISE],
    [71, [-0.04], EASE_FALL],
    [78, [0]],
    [100, [0]],
  ]),
  /** Lapisan K hitam di atas K kuning (warna isi kuning ke hitam). */
  inkFill: points([
    [0.806, [0]],
    [1.12, [1]],
  ]),
  /** Titik merah muncul saat jatuh, lalu berdenyut kecil dan menyusut sampai hilang: [skala, opacity]. */
  dot: track(0.45, 0.6, [
    [0, [1, 0]],
    [5, [1, 1]],
    [62, [1, 1], EASE_CSS],
    [74, [1.25, 1], EASE_SHRINK],
    [100, [0, 0]],
  ]),
  /** Lebar AWAL yang tersingkap, 0..1 dari lebar penuh. */
  awalGrow: track(1.06, 0.55, [
    [0, [0], EASE_GROW],
    [100, [1]],
  ]),
  /** AWAL: [opacity, geser X dalam em]. */
  awalText: track(1.1, 0.5, [
    [0, [0, -0.5], EASE_AWAL],
    [100, [1, 0]],
  ]),
  /** Wordmark memudar sebelum lingkaran membesar (tanpa skala, agar huruf tetap tajam): [opacity]. */
  wordOut: track(2.0, 0.25, [
    [0, [1], EASE_WORD_OUT],
    [100, [0]],
  ]),
  /** Jari-jari lubang dan cincin, 0..1 dari jari-jari penuh layar. */
  hole: track(2.05, 0.55, [
    [0, [0], EASE_REVEAL],
    [100, [1]],
  ]),
  /** Opacity cincin tinta. */
  ring: track(2.05, 0.55, [
    [0, [1], EASE_REVEAL],
    [88, [1], EASE_REVEAL],
    [100, [0]],
  ]),
} as const;
