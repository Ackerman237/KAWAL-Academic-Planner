/**
 * Cerita pembuka pertama kali "benang kusut jadi garis lurus" (Figma 22:5774).
 * Angka panel storyboard digambar 1/3, jadi dikali P ke satuan bingkai 390 x 844.
 */
import { samplePath } from './pathMorph.ts';
import { DAILY } from './splashDaily.ts';
import { points, type Bezier, type Key } from './splashTimeline.ts';

const P = 3;
const EASE_MOVE: Bezier = [0.6, 0, 0.25, 1];
const EASE_FALL: Bezier = [0.3, 0.9, 0.4, 1.2];

/** Detik mulai tiap adegan; satu batang kemajuan per adegan. */
export const SCENE_STARTS = [0, 1.3, 2.6, 3.9, 5.1, 6.1, 7.4, 8.4, 9.4, 10.4] as const;
export const STORY_END = 11.9;
export const STORY_EXIT_MS = 700;

export function sceneAt(t: number): number {
  let scene = 0;
  for (let i = 1; i < SCENE_STARTS.length; i++) if (t >= SCENE_STARTS[i]!) scene = i;
  return scene;
}

/** Nilai per adegan: ditahan, lalu bergerak ke nilai berikutnya di awal adegan. */
function scenes(values: readonly (readonly number[])[], move = 0.7, delay = 0, ease: Bezier = EASE_MOVE): Key[] {
  const frames: [number, readonly number[], Bezier][] = [[0, values[0]!, ease]];
  for (let i = 1; i < values.length; i++) {
    const at = SCENE_STARTS[i]! + delay;
    frames.push([at, values[i - 1]!, ease], [at + move, values[i]!, ease]);
  }
  return points(frames);
}

const LINE_POINTS = 120;
const line = (d: string, x: number, y: number) => samplePath(d, LINE_POINTS, x * P, y * P, P);

const WAVE = line('M 0 19.1 C 30 -10.9 55 51.1 85 19.1 C 115 -12.9 123 1.1 145 19.1', -5, 130.9);
const BUSY = line('M 0 0 C 33 30 65 -14 97 18 C 129 50 130 4 145 12', -5, 100);
const LATE = line('M 0 0 C 33 12 57 -10 89 28 C 121 66 130 0 145 6', -5, 100);
const KNOT = line(
  'M 0 27.2 C 64 -52.8 124 67.2 64 87.2 C 4 107.2 8 37.2 78 13.2 C 148 -10.8 134 137.2 54 143.2 C -26 149.2 0 93.2 108 49.2 C 216 5.2 14 127.2 34 167.2',
  6,
  82.8
);
const PULL = line('M 0 7.32 C 45 -11.68 55 28.32 70 7.32 C 85 -13.68 95 18.32 145 7.32', -5, 131.68);
const STRAIGHT = line('M 0 0 L 145 0', -5, 139);
const CARD = line(
  'M 0 0 L 74 0 C 84.67 0 90 5.33 90 16 L 90 90 C 90 100.67 84.67 106 74 106 L 16 106 C 5.33 106 0 100.67 0 90 L 0 16',
  20,
  100
);

/** Bentuk garis per adegan (adegan 0 sampai 6). */
export const LINE_SHAPES = scenes([WAVE, BUSY, LATE, KNOT, PULL, STRAIGHT, CARD], 0.8);
/** [bagian garis yang tergambar] */
export const LINE_DRAW = points([
  [0.3, [0], [0.4, 0, 0.2, 1]],
  [1.2, [1]],
]);
/** [tebal garis, celah putus-putus, opacity] */
export const LINE_STYLE = scenes(
  [
    [7.8, 0, 1],
    [7.2, 0, 1],
    [7.2, 0, 1],
    [7.2, 0, 1],
    [7.2, 0, 1],
    [7.8, 0, 1],
    [7.2, 120, 1],
    [7.2, 120, 0],
  ],
  0.4
);
export const LINE_DASH = 480;
/** Potongan garis di kiri kartu (22:5960). */
export const CARD_STUB = { x1: -15, x2: 60, y: 300, width: 7.2 } as const;

export type TagKind = 'quiz' | 'practicum' | 'task' | 'meeting';
export const TAG_KINDS: readonly TagKind[] = [
  'quiz', 'practicum', 'task', 'meeting', 'quiz', 'practicum', 'task', 'meeting', 'quiz', 'practicum',
];
export const TAG_HEIGHT = 36;

type Spot = readonly [number, number, number] | null;
/** [x, y panel, miring derajat] tiap tag di tiap adegan (0..7); null = tidak tampil. */
const TAG_SPOTS: readonly (readonly Spot[])[] = [
  [],
  [
    [8, 112, 0], [34, 106, -4], [60, 121, 3], [88, 126, -5],
    [16, 136, 6], [52, 140, -3], [80, 146, 4], [44, 160, -6],
  ],
  [[8, 108, 0], [34, 108, -3], [60, 118, 3], [16, 130, 5], [46, 136, -4], [92, 196, -28]],
  [
    [30, 120, 18], [70, 100, -20], [50, 150, 28], [76, 164, -11], [24, 186, -27],
    [68, 200, 14], [44, 226, -19], [86, 132, 26], [56, 118, -8], [40, 170, 8],
  ],
  [[44, 126, 10], [66, 138, -12], [56, 148, 6], [48, 140, -8]],
  [[6, 142, 0], [36, 142, 0], [66, 142, 0], [96, 142, 0]],
  [[30, 128, 0], [62, 128, 0], [30, 152, 0], [62, 152, 0], [46, 176, 0]],
  [],
];
const TAG_WIDTHS = [30, 30, 30, 30, 30, 26, 26, 26] as const;
/** Tempat tag disembunyikan: di atas layar (belum jatuh) atau di tengah kartu (sudah masuk logo). */
const ABOVE = -60;
const CENTER: readonly [number, number] = [50, 139];

/** Keyframe tiap tag: [x, y, miring, lebar, opacity] dalam satuan bingkai. */
export const TAG_TRACKS: readonly Key[][] = TAG_KINDS.map((_, i) => {
  let last: readonly number[] = [(TAG_SPOTS[1]![i]?.[0] ?? TAG_SPOTS[3]![i]![0]) * P, ABOVE * P, 0, 30 * P, 0];
  const values = TAG_SPOTS.map((spots, scene) => {
    const spot = spots[i] ?? null;
    if (spot) last = [spot[0] * P, spot[1] * P, spot[2], TAG_WIDTHS[scene]! * P, 1];
    else if (scene >= 4) last = [CENTER[0] * P, CENTER[1] * P, 0, TAG_WIDTHS[scene]! * P, 0];
    else last = [last[0]!, last[1]!, last[2]!, last[3]!, 0];
    return last;
  });
  return scenes(values, 0.55, i * 0.035, EASE_FALL);
});

/** Opacity elemen yang hanya milik satu adegan. */
function only(scene: number, fadeIn = 0.35, delay = 0.2): Key[] {
  const start = SCENE_STARTS[scene]! + delay;
  const end = SCENE_STARTS[scene + 1]!;
  return points([
    [start, [0]],
    [start + fadeIn, [1]],
    [end, [1]],
    [end + 0.25, [0]],
  ]);
}

export const CAPTION_SCENES = [1, 2, 3, 4, 5] as const;
export const CAPTIONS = CAPTION_SCENES.map((scene) => only(scene, 0.35, 0.1));
/** Bekas tag yang tertunda dan jejak jatuhnya (22:5846, 22:5853). */
export const LATE_MARKS = only(2, 0.3, 0.45);
export const LATE_SLOT = { x: 246, y: 378, w: 90, h: 36, r: 12, dash: 8 } as const;
export const LATE_TRAIL = { d: 'M 288 414 C 300 480 312 528 294 576', width: 3, dash: 6 } as const;
/** Panah tarik di ujung garis (22:5924, 22:5925). */
export const PULL_ARROWS = only(4, 0.3, 0.4);
export const ARROW_SPOTS = [12, 336] as const;
export const ARROW_Y = 381;
export const HOURS_FADE = only(5, 0.3, 0.55);
export const HOURS = ['07.30', '10.00', '13.00', '19.00'] as const;
export const HOURS_X = [24, 114, 204, 294] as const;
export const HOURS_Y = 372;
export const STUB_FADE = only(6, 0.3, 0.5);
export const RING_GHOSTS = only(6, 0.4, 0.6);
export const RING_GHOST_BOXES = [
  { x: 114, y: 276, w: 30, h: 48 },
  { x: 246, y: 276, w: 30, h: 48 },
] as const;

/** Adegan logo dan kata memakai gerak splash harian, digeser sebesar ini. */
export const DAILY_OFFSET = SCENE_STARTS[8] - DAILY.yellow[0]!.t;

/** [skala, opacity] kartu logo menggantikan garis kartu. */
export const LOGO_IN = points([
  [SCENE_STARTS[7], [1.27, 0]],
  [SCENE_STARTS[7] + 0.5, [1, 1]],
]);
/** [geser Y, opacity] cincin jatuh. */
export const RINGS_IN = points([
  [SCENE_STARTS[7] + 0.15, [-60, 0], [0.55, 0, 1, 0.45]],
  [SCENE_STARTS[7] + 0.42, [0, 1]],
]);
/** [opacity angka hari ini, opacity huruf K] */
export const DAY_TO_LETTER = points([
  [SCENE_STARTS[7] + 0.5, [0.5, 0]],
  [SCENE_STARTS[7] + 0.75, [0, 1]],
]);

export const TAGLINE_IN = points([
  [SCENE_STARTS[9], [0, 14]],
  [SCENE_STARTS[9] + 0.45, [1, 0]],
]);
/** [opacity, geser Y] tombol Mulai dan tautan Lewati di bawahnya. */
export const BUTTON_IN = points([
  [STORY_END - 0.6, [0, 18]],
  [STORY_END - 0.2, [1, 0]],
]);

export const STORY_LAYOUT = {
  captionTop: 36,
  wordCenterY: 354,
  taglineTop: 465,
  button: { top: 570, width: 258, height: 78 },
  skipTop: 672,
  /** Tepi bergelombang tirai keluar (22:6024), digambar 1/3. */
  exitWave: { height: 286, reach: 14, width: 7.8 },
} as const;
