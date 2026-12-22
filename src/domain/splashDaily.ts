import { points, track, type Bezier, type Frame, type Key } from './splashTimeline.ts';

const EASE_OUT: Bezier = [0.15, 0.6, 0.25, 1];
const EASE_SETTLE: Bezier = [0.3, 0, 0.3, 1];
const EASE_FALL: Bezier = [0.55, 0, 1, 0.45];
const EASE_RISE: Bezier = [0, 0.55, 0.45, 1];
const EASE_SHRINK: Bezier = [0.5, 0, 0.75, 0];
const EASE_PLACE: Bezier = [0.5, 0, 0.2, 1];
const EASE_POP: Bezier = [0.2, 0.9, 0.3, 1];
const EASE_SPREAD: Bezier = [0.55, 0, 0.2, 1];
const EASE_EXIT: Bezier = [0.4, 0, 0.8, 0.4];
const EASE_REVEAL: Bezier = [0.65, 0, 0.25, 1];
const EASE_REVEAL_B: Bezier = [0.5, 0, 0.2, 1];
const EASE_REVEAL_C: Bezier = [0.4, 0, 0.15, 1];

const EXIT_AT = 2.2;
const EXIT_STEP = 0.04;

export const DAILY_LAYOUT = {
  fontSize: 64,
  wordCenterY: 384,
  ringStroke: 2,
  kStage: 2.4,
  capRatio: 0.7,
  ascentRatio: 0.974,
  descentRatio: 0.236,
} as const;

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

export const K_BIG = 1.3;

export const K_GAP_EM = 0.05;

export const K_ALIGN = { shiftEm: 0.017, scale: 1 } as const;

export const REVEAL_RING = { scalePerRadius: 50, minHole: 0.04, outerFrac: 0.5 } as const;
export const DAILY_WORD = ['A', 'W', 'A', 'L'] as const;

function letter(start: number, exit: number): Key[] {
  return [
    ...track(start, 0.46, [
      [0, [0, 0.35, 0.8, 0.15], EASE_POP],
      [24, [1, 0.04, 0.86, 1.2], EASE_SETTLE],
      [56, [1, 0, 1.08, 0.9], EASE_SETTLE],
      [80, [1, 0, 0.98, 1.03], EASE_SETTLE],
      [100, [1, 0, 1, 1]],
    ]),
    ...points([
      [exit, [1, 0, 1, 1], EASE_EXIT],
      [exit + 0.2, [0, -0.28, 0.94, 1.12]],
    ]),
  ];
}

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
  total: 3.07,
  settled: 2.15,
  reveal: 2.52,
  darkUntil: 1.3,
  stem: track(0.08, 0.38, [
    [0, [0, 0.28], EASE_OUT],
    [100, [1, 0]],
  ]),
  arms: track(0.3, 0.45, [
    [0, [0, 0.15], EASE_OUT],
    [55, [1, 1.06], EASE_SETTLE],
    [80, [1, 0.99], EASE_SETTLE],
    [100, [1, 1]],
  ]),
  dotDrop: track(0.6, 0.5, [
    [0, [-3, 0.9, 1.15], EASE_FALL],
    [28, [0, 1.28, 0.74], EASE_RISE],
    [42, [-0.22, 0.92, 1.12], EASE_FALL],
    [60, [0, 1.16, 0.84], EASE_RISE],
    [72, [-0.05, 0.97, 1.03], EASE_FALL],
    [82, [0, 1, 1]],
    [100, [0, 1, 1]],
  ]),
  dot: track(0.6, 0.5, [
    [0, [1, 0]],
    [6, [1, 1]],
    [82, [1, 1], EASE_SHRINK],
    [100, [1.7, 0]],
  ]),
  pings: [ping(0.74, 0.55, 0.9, 3.2), ping(0.9, 0.45, 0.6, 2.2)],
  darkHole: track(0.98, 0.6, [
    [0, [0], EASE_SPREAD],
    [100, [1]],
  ]),
  inkFill: points([
    [1.14, [0]],
    [1.42, [1]],
  ]),
  kPlace: track(0, 1.7, [
    [0, [DAILY_LAYOUT.kStage, 1]],
    [65, [DAILY_LAYOUT.kStage, 1], EASE_PLACE],
    [88, [0.95, -0.05], EASE_SETTLE],
    [100, [1, 0]],
  ]),
  letters: [0, 1, 2, 3].map((i) => letter(1.5 + 0.06 * i, EXIT_AT + EXIT_STEP * (i + 1))),
  kOut: track(EXIT_AT, 0.2, [
    [0, [1, 0], EASE_EXIT],
    [100, [0, -0.28]],
  ]),
  holes: [
    track(2.38, 0.55, [
      [0, [0], EASE_REVEAL],
      [100, [1]],
    ]),
    track(2.45, 0.55, [
      [0, [0], EASE_REVEAL_B],
      [100, [1]],
    ]),
    track(2.52, 0.55, [
      [0, [0], EASE_REVEAL_C],
      [100, [1]],
    ]),
  ],
} as const;
