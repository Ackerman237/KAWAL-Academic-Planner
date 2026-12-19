/**
 * Garis waktu splash buka harian (papan G, design-refs/splash/Daily.dc.html).
 * Layar gelap, K penggaris kuning berputar masuk lalu membesar; latar berubah krem dan K
 * menjadi hitam; AWAL melebar keluar dari K sampai terbaca satu kata KAWAL (titik merah
 * hilang). Penutup: lingkaran bergaris tinta membesar dari tengah menyingkap beranda.
 */
import { EASE_CSS, points, track, type Bezier } from './splashTimeline.ts';

const EASE_SPIN_IN: Bezier = [0.15, 0.6, 0.25, 1];
const EASE_SPIN_SETTLE: Bezier = [0.6, 0, 0.2, 1];
const EASE_GROW: Bezier = [0.7, 0, 0.2, 1];
const EASE_AWAL: Bezier = [0.2, 0.8, 0.2, 1];
const EASE_WORD_OUT: Bezier = [0.4, 0, 0.2, 1];
const EASE_REVEAL: Bezier = [0.65, 0, 0.25, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_POP: Bezier = [0.2, 0.8, 0.3, 1];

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

/** Rasio viewBox simbol K penggaris ("200 194 600 606"): tinggi batang 580 = tinggi huruf kapital. */
export const K_MARK = { viewBox: '200 194 600 606', w: 600, h: 606, stem: 580 } as const;

export const DAILY = {
  /** Detik lingkaran penutup selesai: splash dilepas. */
  total: 2.98,
  /** Waktu tampilan akhir dipakai saat animasi mati (HP ringan / reduce motion). */
  settled: 2.1,
  /** Detik lingkaran mulai menyingkap aplikasi. */
  reveal: 2.3,
  /** Bilah status ikut gelap sampai latar mulai berubah krem. */
  darkUntil: 1.0,
  /** Opacity lapisan gelap. */
  dark: track(0, 1.32, [
    [0, [1]],
    [76, [1]],
    [100, [0]],
  ]),
  /** K berputar seperti koin: [skala, rotateY derajat]. */
  spin: track(0.1, 1.5, [
    [0, [0.3, -540], EASE_SPIN_IN],
    [55, [1.3, 0]],
    [62, [1.3, 0], EASE_SPIN_SETTLE],
    [85, [0.97, 0]],
    [100, [1, 0]],
  ]),
  /** Opacity K penggaris saat muncul. */
  spinOpacity: points([
    [0.1, [0], EASE_SPIN_IN],
    [0.22, [1]],
  ]),
  /** K penggaris pamit perlahan: [skala, opacity], dikalikan dengan putaran. */
  kOut: track(1.35, 0.45, [
    [0, [1, 1], EASE_SHRINK],
    [100, [0.55, 0]],
  ]),
  /** Lapisan K hitam di atas K kuning (warna isi kuning ke hitam). */
  inkFill: points([
    [1.006, [0]],
    [1.36, [1]],
  ]),
  /** Titik merah berdenyut kecil lalu menyusut sampai hilang: [skala, opacity]. */
  dot: track(0.95, 0.4, [
    [0, [1, 1], EASE_CSS],
    [30, [1.25, 1], EASE_SHRINK],
    [100, [0, 0]],
  ]),
  /** Huruf K asli tumbuh dari kecil dengan sedikit pantulan: [opacity, skala]. */
  glyph: track(1.45, 0.55, [
    [0, [0, 0.4], EASE_POP],
    [60, [1, 1.08], EASE_CSS],
    [100, [1, 1]],
  ]),
  /** Lebar AWAL yang tersingkap, 0..1 dari lebar penuh. */
  awalGrow: track(1.02, 0.62, [
    [0, [0], EASE_GROW],
    [100, [1]],
  ]),
  /** AWAL: [opacity, geser X dalam em]. */
  awalText: track(1.06, 0.6, [
    [0, [0, -0.5], EASE_AWAL],
    [100, [1, 0]],
  ]),
  /** Wordmark menyusut dan memudar sebelum lingkaran membesar: [opacity, skala]. */
  wordOut: track(2.25, 0.3, [
    [0, [1, 1], EASE_WORD_OUT],
    [100, [0, 0.94]],
  ]),
  /** Jari-jari lubang dan cincin, 0..1 dari jari-jari penuh layar. */
  hole: track(2.3, 0.68, [
    [0, [0], EASE_REVEAL],
    [100, [1]],
  ]),
  /** Opacity cincin tinta. */
  ring: track(2.3, 0.68, [
    [0, [1], EASE_REVEAL],
    [88, [1], EASE_REVEAL],
    [100, [0]],
  ]),
} as const;
