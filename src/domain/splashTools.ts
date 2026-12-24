/**
 * Alat tulis di cerita pembuka: pulpen menggambar benang, gunting memotong tali
 * (jadwal tertunda), penggaris meluruskan (atur rencana). Satuan bingkai 390 x 844.
 */
import { ROPE_DRAW, ROPE_POINTS, SCENE_STARTS, SNAP_DELAY, SNAPPED_HANG, ropeAt } from './splashStory.ts';
import { points, sample } from './splashTimeline.ts';

export interface ToolPose {
  x: number;
  y: number;
  /** Radian. */
  angle: number;
  opacity: number;
}

function smooth(v: number): number {
  'worklet';
  const c = v < 0 ? 0 : v > 1 ? 1 : v;
  return c * c * (3 - 2 * c);
}

const GONE: ToolPose = { x: -400, y: -400, angle: 0, opacity: 0 };
const PEN_TILT = -0.85;

/** Ujung pulpen mengikuti ujung benang yang sedang tergambar, lalu diangkat. */
export function penPose(t: number): ToolPose {
  'worklet';
  const lift = smooth((t - 1.7) / 0.55);
  if (t < 0.1 || lift >= 1) return GONE;
  const drawn = sample(t, ROPE_DRAW)[0]!;
  const line = ropeAt(t, []);
  // Sebelum benang masuk layar, pulpen menunggu di tepi kiri.
  const first = Math.round((ROPE_POINTS - 1) * 0.08);
  const last = Math.round((ROPE_POINTS - 1) * 0.9);
  const i = Math.max(first, Math.min(last, Math.round(drawn * (ROPE_POINTS - 1))));
  return {
    x: line[i * 2]! + 40 * lift,
    y: line[i * 2 + 1]! - 90 * lift,
    // Sedikit bergoyang seperti sedang menulis.
    angle: PEN_TILT + 0.07 * Math.sin(t * 17) * (1 - lift),
    opacity: smooth((t - 0.1) / 0.25) * (1 - lift),
  };
}

/** Saat tali putus, detik. */
export const SNIP_AT = SCENE_STARTS[2] + SNAP_DELAY;
/** Ujung bilah berjarak sekian dari poros gunting. */
const BLADE = 38 * 1.35;

/** Gunting datang dari kanan, memotong tali barang yang "tertunda", lalu pergi. */
export function scissorsPose(t: number): ToolPose & { open: number } {
  'worklet';
  const come = smooth((t - (SNIP_AT - 0.75)) / 0.6);
  const leave = smooth((t - (SNIP_AT + 0.35)) / 0.6);
  if (come <= 0 || leave >= 1) return { ...GONE, open: 0 };
  const line = ropeAt(SNIP_AT, []);
  const i = Math.round(SNAPPED_HANG[0] * (ROPE_POINTS - 1));
  const x = line[i * 2]! + BLADE;
  const y = line[i * 2 + 1]! + SNAPPED_HANG[1] - 24;
  return {
    x: x + (1 - come) * 190 + leave * 170,
    y: y + (1 - come) * 50 - leave * 40,
    angle: (1 - come) * 0.3,
    // Terbuka saat mendekat, menutup cepat tepat di tali.
    open: 0.42 * (1 - smooth((t - (SNIP_AT - 0.1)) / 0.1)) + 0.3 * smooth((t - (SNIP_AT + 0.2)) / 0.25),
    opacity: come * (1 - leave),
  };
}

export const RULER = { width: 330, height: 28, top: 345 } as const;
/** [tepi kiri, opacity] penggaris: meluncur masuk, menahan garis, lalu keluar. */
export const RULER_SLIDE = points([
  [SCENE_STARTS[5], [-340, 0], [0.2, 0.8, 0.3, 1]],
  [SCENE_STARTS[5] + 0.2, [-250, 1], [0.2, 0.8, 0.3, 1]],
  [SCENE_STARTS[5] + 0.9, [30, 1]],
  [SCENE_STARTS[5] + 1.9, [30, 1], [0.6, 0, 0.9, 0.5]],
  [SCENE_STARTS[5] + 2.6, [400, 0]],
]);
