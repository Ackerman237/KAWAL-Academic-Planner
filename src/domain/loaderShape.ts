/**
 * Bentuk loading KAWAL: huruf K logo melebur jadi lengkung, berputar dua kali, lalu jadi K lagi.
 *
 * K disusun dari tiga goresan setebal logo (lengan atas, batang, lengan bawah) dan tiap goresan
 * membengkok jadi sepertiga lengkung. Tebalnya selalu sama, jadi tidak ada bagian yang menggumpal
 * atau menipis.
 */
type Point = [number, number];

export const LOADER_STROKE = 15.5;
const SAMPLES = 24;
const RADIUS = 31;
/** Celah lengkung di kanan, searah dengan takik huruf K. */
const GAP = Math.PI / 2;

const line = ([ax, ay]: Point, [bx, by]: Point): Point[] =>
  Array.from({ length: SAMPLES }, (_, i) => {
    const f = i / (SAMPLES - 1);
    return [ax + (bx - ax) * f, ay + (by - ay) * f];
  });

/** Urut dari ujung atas lengkung ke ujung bawah, lewat kiri. */
const third = (index: number): Point[] => {
  const span = (Math.PI * 2 - GAP) / 3;
  return Array.from({ length: SAMPLES }, (_, i) => {
    const a = -GAP / 2 - span * (index + i / (SAMPLES - 1));
    return [50 + RADIUS * Math.cos(a), 50 + RADIUS * Math.sin(a)];
  });
};

/** Sumbu goresan K pada bidang 100×100 (diukur dari path logo). */
export const LOADER_K: number[] = [
  line([64.5, 26.5], [42, 50]),
  line([35, 28], [35, 72]),
  line([42, 50], [64.5, 73.5]),
].flat(2);

export const LOADER_ARC: number[] = [third(0), third(1), third(2)].flat(2);

/** Bayangan hanya ada selama berputar; saat melebur ia akan tampak sebagai tepian ganda. */
export function loaderTrailOpacity(t: number): number {
  'worklet';
  return Math.max(0, Math.min(1, (t - 0.3) / 0.08, (0.76 - t) / 0.08));
}

/** Path (tiga goresan) pada saat `t` (0..1) dalam satu siklus; `lag` menahan putarannya saja. */
export function loaderPath(t: number, k: number[], arc: number[], lag = 0): string {
  'worklet';
  const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
  const melt = ease(clamp((t - 0.06) / 0.26)) * (1 - ease(clamp((t - 0.7) / 0.26)));
  const turn = ease(clamp((t - lag - 0.24) / 0.54)) * Math.PI * 4;
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const n = k.length / 6;
  const mix = (i: number, pace: number) => k[i]! + (arc[i]! - k[i]!) * pace;
  // Batang melengkung lebih dulu, supaya tidak pernah tampak garis lurus yang memotong lengkungnya.
  const stemPace = 1 - Math.pow(1 - melt, 6);
  const stem = (f: number, axis: number) => {
    const at = f * (n - 1);
    const i = Math.min(Math.floor(at), n - 2);
    const a = mix((n + i) * 2 + axis, stemPace);
    return a + (mix((n + i + 1) * 2 + axis, stemPace) - a) * (at - i);
  };
  // Pangkal lengan selalu menempel di batang dan cepat sampai ke ujungnya, supaya ujung batang tidak
  // menonjol dan memotong bentuknya.
  const slide = 1 - Math.pow(1 - melt, 4);
  const joint = [
    [stem(0.5 - 0.5 * slide, 0) + 7 * (1 - slide), stem(0.5 - 0.5 * slide, 1)],
    [stem(0.5 + 0.5 * slide, 0) + 7 * (1 - slide), stem(0.5 + 0.5 * slide, 1)],
  ];
  let d = '';
  for (let p = 0; p < n * 3; p++) {
    const part = Math.floor(p / n);
    const i = p * 2;
    let x = mix(i, part === 1 ? stemPace : melt);
    let y = mix(i + 1, part === 1 ? stemPace : melt);
    if (part !== 1) {
      const upper = part === 0;
      const end = (upper ? n - 1 : n * 2) * 2;
      const weight = upper ? (p % n) / (n - 1) : 1 - (p % n) / (n - 1);
      const [jx, jy] = joint[upper ? 0 : 1]!;
      x += (jx! - mix(end, melt)) * weight;
      y += (jy! - mix(end + 1, melt)) * weight;
    }
    x -= 50;
    y -= 50;
    d += (p % n === 0 ? 'M' : 'L') + (50 + x * cos - y * sin).toFixed(2) + ' ' + (50 + x * sin + y * cos).toFixed(2);
  }
  return d;
}
