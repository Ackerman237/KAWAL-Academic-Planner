/**
 * Gambar Kayo diam untuk layar-layar app: satu badan, beberapa ekspresi, dan bendanya.
 * Acuannya `design-refs/kayo/contoh-pose.html`. Badannya 104 x 118 seperti logo; bidang gambarnya
 * lebih lebar supaya topi dan benda di samping muat. Warna benda bagian dari gambar, jadi sama di
 * semua palet dan mode.
 */
import { KAWAL_ALARM, KAWAL_STORY as S } from './tokens.ts';

export type KayoMood = 'calm' | 'happy' | 'eager' | 'thinking' | 'surprised' | 'sleepy';
export type KayoItem =
  | 'none' | 'cap' | 'toga' | 'books' | 'pencil' | 'school' | 'calendar' | 'camera' | 'bell' | 'flag' | 'box'
  | 'magnifier' | 'cup' | 'home' | 'plus' | 'check' | 'photo' | 'alert';
/** `snug`: tanpa ruang kosong di atas. `bust`: badannya saja, untuk ukuran ikon. */
export type KayoFrame = 'full' | 'snug' | 'bust';

export interface KayoLook {
  mood?: KayoMood;
  item?: KayoItem;
  /** Arah pandang, -1..1. */
  lookX?: number;
  lookY?: number;
  /** Miring, derajat. */
  tilt?: number;
  frame?: KayoFrame;
}

/**
 * Bidang gambar: tepi kiri dan atas, lebar, tinggi, letak telapak kaki, dan jarak tengah badan
 * ke tengah bidang (badannya agak ke kiri karena bendanya di kanan).
 */
export const KAYO_ART = { x: -38, y: -46, w: 208, h: 170, feet: 118, offCenter: 14 } as const;

/** Benda yang menjulang di atas kepala; bingkai `snug` memberinya ruang. */
const TALL: Partial<Record<KayoItem, number>> = { cup: -20, flag: -42, cap: -24, toga: -26 };

export function kayoBox(frame: KayoFrame = 'full', item: KayoItem = 'none') {
  if (frame === 'bust') return { x: -2, y: -2, w: 108, h: 122 };
  if (frame === 'full') return KAYO_ART;
  const y = TALL[item] ?? -4;
  return { x: KAYO_ART.x, y, w: KAYO_ART.w, h: KAYO_ART.feet + 4 - y };
}

const EYE = KAWAL_ALARM.screen.bg;
const RED = '#C4524A';
const RED_DARK = '#A63F38';
const BLUE = '#4F7F8F';
const TAN = '#C98A4B';
const TAN_DARK = '#A06B34';
const WOOD = '#8A5A34';
const PAPER = S.paper;

const line = (d: string, color: string, width: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (d: string, color: string) => `<path d="${d}" fill="${color}"/>`;
const box = (x: number, y: number, w: number, h: number, r: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const dot = (x: number, y: number, r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

function eyes(mood: KayoMood, lookX: number, lookY: number): string {
  const dx = lookX * 11;
  const y = 60 + lookY * 11;
  const bar = (x: number, half: number, width = 12.5) => line(`M${x + dx} ${y - half}V${y + half}`, EYE, width);
  const smile = (x: number) => line(`M${x + dx - 9} ${y + 4}Q${x + dx} ${y - 16} ${x + dx + 9} ${y + 4}`, EYE, 7);
  switch (mood) {
    case 'happy':
      return smile(36) + smile(68);
    case 'eager':
      return bar(37, 9.5, 14) + bar(67, 9.5, 14) + dot(39.5 + dx, y - 8, 3.2, PAPER) + dot(69.5 + dx, y - 8, 3.2, PAPER);
    case 'surprised':
      return (
        dot(35 + dx, y, 11, EYE) + dot(69 + dx, y, 11, EYE) + dot(38.5 + dx, y - 4, 3.4, PAPER) + dot(72.5 + dx, y - 4, 3.4, PAPER)
      );
    case 'thinking':
      return bar(37, 6.5) + bar(67, 3) + line(`M${58 + dx} ${y - 21}Q${67 + dx} ${y - 27} ${76 + dx} ${y - 22}`, EYE, 5);
    case 'sleepy':
      return line(`M${27 + dx} ${y}Q${36 + dx} ${y + 10} ${45 + dx} ${y}M${59 + dx} ${y}Q${68 + dx} ${y + 10} ${77 + dx} ${y}`, EYE, 6);
    default:
      return bar(37, 6.5) + bar(67, 6.5);
  }
}

const book = (x: number, y: number, w: number, cover: string, spine: string) =>
  box(x, y, w, 13, 3, cover) + box(x + 6, y + 3, w - 6, 7, 1, PAPER) + box(x, y, 7, 13, 3, spine);

const CONFETTI = ([
  [-22, -16, RED], [-8, -34, S.line], [14, -30, BLUE], [44, -38, TAN], [74, -32, RED],
  [104, -28, '#7FA88B'], [122, -6, S.line], [-30, 18, '#7FA88B'], [128, 24, BLUE],
] as const)
  .map(([x, y, color], i) =>
    `<rect x="${x}" y="${y}" width="9" height="5" rx="1.5" fill="${color}" transform="rotate(${i * 47} ${x} ${y})"/>`)
  .join('');

const SCHOOL_WINDOWS = [108, 141]
  .flatMap((x) => [62, 83].map((y) => box(x, y, 11, 13, 2.5, BLUE) + box(x, y, 11, 4, 2, '#7FA9B8')))
  .join('');

const CALENDAR_DAYS = Array.from({ length: 6 }, (_, i) =>
  box(7 + (i % 3) * 12, 19 + Math.floor(i / 3) * 11, 7, 7, 2, i === 4 ? RED : '#C9C5B4')).join('');

const snooze = (x: number, y: number, s: number) => line(`M${x} ${y}h${s}l${-s} ${s}h${s}`, '#8F9A92', 3.4);

interface ItemArt {
  back?: string;
  front?: string;
  /** Dipakai di kepala; menutup gantungan kanan. */
  hat?: string;
  /** Bayangan benda di badan Kayo: x, y, lebar. */
  shade?: [number, number, number];
}

const ITEMS: Record<KayoItem, ItemArt> = {
  none: {},
  cap: {
    hat: `<g transform="rotate(9 66 16)">${fill('M31 21Q31 -19 66 -19Q101 -19 101 21Z', RED)}${fill('M52 -16Q66 -22 80 -16L84 21H48Z', PAPER)}${fill('M31 21Q32 4 37 -4Q35 10 37 21Z', RED_DARK)}${dot(66, 3, 5.5, S.line)}${dot(66, 3, 2.4, S.lineShade)}${dot(66, -19, 4, RED_DARK)}${fill('M27 17Q66 8 107 17Q122 21 122 28Q122 32 116 31Q70 20 29 28Q22 22 27 17Z', RED_DARK)}${fill('M29 28Q70 20 116 31Q70 26 33 32Z', S.lineShade)}</g>`,
  },
  toga: {
    hat: `<g transform="rotate(8 64 4)">${fill('M36 0V19Q64 31 92 19V0Z', '#1B2F27')}${fill('M37 22Q64 33 92 21V25Q64 36 38 26Z', S.lineShade)}${fill('M64 -23L124 -4V0L64 18L4 0V-4Z', '#1F3A30')}${fill('M64 -23L124 -4L64 14L4 -4Z', '#33594A')}${dot(64, -5, 3.4, S.lineShade)}${line('M64 -5L110 0V20', '#F2B632', 3.2)}${fill('M105.5 19H114.5L117 36H103Z', '#F2B632')}${line('M105 24H115', S.lineShade, 2.6)}</g>`,
  },
  books: {
    shade: [78, 86, 60],
    front:
      book(84, 105, 54, RED, RED_DARK) + book(88, 92, 48, BLUE, '#3D6673') + book(82, 79, 52, TAN, TAN_DARK) +
      fill('M122 79H128V97L125 93L122 97Z', RED),
  },
  pencil: {
    front: `<g transform="translate(-7 2) rotate(20 122 80)">${box(114, 30, 16, 66, 2, TAN)}${box(124, 30, 6, 66, 2, TAN_DARK)}${box(114, 38, 16, 6, 0, '#C9CFCB')}${box(114, 28, 16, 11, 4, '#E0706A')}${fill('M114 96H130L122 114Z', '#F2D0B0')}${fill('M119 107.5H125L122 114Z', EYE)}</g>`,
  },
  school: {
    back:
      box(96, 52, 58, 66, 4, '#B9A783') + box(96, 52, 58, 61, 4, '#E0D0B0') + fill('M89 55L125 29L161 55Z', RED_DARK) +
      fill('M89 51L125 25L161 51Z', RED) + line('M125 27V6', TAN, 3.4) + fill('M126 5H143L138 11L143 17H126Z', RED) +
      dot(125, 42, 5, PAPER) + SCHOOL_WINDOWS + box(122, 90, 16, 23, 3, WOOD) + dot(134, 102, 1.6, S.line),
  },
  calendar: {
    shade: [86, 75, 50],
    front: `<g transform="translate(92 68) scale(1.05)">${box(-1.5, -1.5, 49, 50, 9, S.paperShade)}${box(0, 0, 46, 42, 8, PAPER)}${fill('M0 8Q0 0 8 0H38Q46 0 46 8V13H0Z', RED)}${CALENDAR_DAYS}</g>`,
  },
  camera: {
    shade: [23, 86, 58],
    front:
      line('M9 50Q-2 84 32 96M95 50Q106 84 72 96', WOOD, 4) + box(26, 83, 52, 35, 9, '#22302A') + box(42, 77, 20, 10, 3, '#33443C') +
      box(26, 83, 52, 30, 9, '#3E5249') + dot(52, 98, 13, PAPER) + dot(52, 98, 10, BLUE) + dot(52, 98, 5, '#33596A') +
      dot(48.5, 94.5, 2.8, PAPER) + dot(70, 90, 2.6, S.line),
  },
  bell: {
    shade: [94, 78, 60],
    front: `<g transform="translate(126 92) scale(1.25)">${dot(0, 17, 6, '#9A6A2E')}${fill('M-18 14Q-13 8 -13 -4Q-13 -18 0 -18Q13 -18 13 -4Q13 8 18 14Z', TAN_DARK)}${fill('M-15 9Q-13 5 -13 -4Q-13 -18 0 -18Q13 -18 13 -4Q13 5 15 9Z', '#E0A35E')}${dot(0, -19, 4, TAN_DARK)}${line('M-7 -4Q-7 -11 -2 -13', PAPER, 2.6, 'opacity="0.75"')}</g>${line('M97 74Q91 82 92 92M155 74Q161 82 160 92', TAN, 3.6)}`,
  },
  flag: {
    back:
      CONFETTI + line('M118 118V24', WOOD, 5) + dot(118, 22, 4.5, S.line) +
      fill('M121 28Q134 20 146 29T168 27L160 41L168 55Q154 62 143 54T121 55Z', RED) +
      fill('M121 48Q134 40 144 48T165 50L168 55Q154 62 143 54T121 55Z', RED_DARK),
  },
  box: {
    front:
      fill('M-16 74H120L112 118H-8Z', '#A97C49') + fill('M-16 74H120L113 112H-9Z', '#CDA26F') +
      fill('M-16 74H120L118.5 82H-14.5Z', '#B0854F') +
      fill('M-16 74L-34 91L-23 98L-9 86ZM120 74L138 91L127 98L113 86Z', '#DDBB8C') + box(33, 91, 38, 16, 4, PAPER) +
      line('M42 99H62', TAN, 3.4),
  },
  magnifier: {
    front:
      line('M88 78L112 104', '#6E4526', 11) + line('M88 77L111 102', TAN_DARK, 7) +
      `<circle cx="72" cy="61.5" r="23" fill="none" stroke="#33596A" stroke-width="7"/>` +
      `<circle cx="72" cy="60" r="23" fill="#E4F1F3" stroke="${BLUE}" stroke-width="6"/>` +
      line('M73 53V68', EYE, 17) + dot(76, 51, 3.6, PAPER) + line('M57 57Q58 51 62 47', '#FFFFFF', 3.6),
  },
  cup: {
    shade: [90, 86, 40],
    front:
      line('M130 94Q144 94 143 102T130 109', '#3D6673', 5.5) + box(96, 86, 35, 32, 9, '#3D6673') + box(96, 86, 35, 27, 9, BLUE) +
      box(96, 96, 35, 6, 0, '#DCEBEE') + line('M107 78Q102 72 107 66T107 54M120 78Q115 72 120 66T120 54', '#A9B7AC', 3.6) +
      snooze(93, 24, 9) + snooze(108, 2, 14),
  },
  home: {
    shade: [82, 82, 60],
    front:
      fill('M90 88L114 66L138 88V118H90Z', '#C9B48C') + fill('M90 88L114 66L138 88V113H90Z', '#EFE0C2') +
      line('M83 93L114 66L145 93', RED_DARK, 7) + line('M83 90L114 63L145 90', RED, 7) + box(107, 97, 15, 21, 3, WOOD) +
      dot(118, 108, 1.6, S.line) + box(94, 95, 9, 9, 2, BLUE) + box(126, 95, 9, 9, 2, BLUE),
  },
  plus: {
    shade: [91, 74, 60],
    front: dot(118, 95, 24, '#152A21') + dot(118, 91, 24, '#3E6B58') + line('M118 81V101M108 91H128', S.line, 6.5),
  },
  check: {
    shade: [86, 78, 50],
    front: box(92, 72, 47, 46, 13, '#2A6B56') + box(92, 72, 47, 40, 13, '#46A084') + line('M104 92L112.5 101L128 83', PAPER, 7),
  },
  photo: {
    shade: [84, 74, 50],
    front: `<g transform="rotate(8 116 92)">${box(90, 66, 52, 56, 7, '#BDBBAC')}${box(91, 67, 50, 51, 6, PAPER)}${box(97, 73, 38, 32, 3, '#7FA9B8')}${dot(116, 86, 7, '#F2D0B0')}${fill('M103 105Q104 94 116 94T129 105Z', RED)}</g>`,
  },
  alert: { front: line('M-14 24L-26 14M-18 44H-32M118 24L130 14M122 44H136', TAN, 5) },
};

const ITEM_SHADE = '#E6BD35';
/** Bayangan mengikuti sudut badan bila bendanya melewati tepi kanan. */
function itemShade([x, y, w]: [number, number, number]): string {
  if (x + w < 104) return box(x, y, w, 24, 11, ITEM_SHADE);
  return fill(`M${x} 110V${y + 12}Q${x} ${y} ${x + 12} ${y}H104V86Q104 110 80 110Z`, ITEM_SHADE);
}

const loop = (x: number) =>
  `<rect x="${x}" y="1.9" width="7.2" height="25" rx="3.6" fill="none" stroke="${S.line}" stroke-width="3.75"/>`;

const FLAME = 'M0 3C-19 3 -24 -13 -17 -26C-13 -20 -9 -20 -8 -25C-8 -36 0 -44 7 -51C6 -38 22 -30 20 -12C19 -2 11 3 0 3Z';
export const FLAME_COLORS = ['#D9482B', '#F5862B', '#FFE27A'] as const;
/** Satu lidah api; titik 0,0 di pangkalnya. */
export const flameTongue = (color: string) => fill(FLAME, color);

/** Badan Kayo saja, untuk ditaruh di dalam gambar lain (104 x 118); `fire` menyalakan api di kepalanya. */
export function kayoBody({ mood = 'calm', lookX = 0, lookY = 0 }: KayoLook, fire = false): string {
  const head = fire
    ? `<g transform="translate(49.5 19) scale(1.08)">${flameTongue(FLAME_COLORS[0])}<g transform="translate(1 1) scale(.7)">${flameTongue(FLAME_COLORS[1])}</g><g transform="translate(1 1) scale(.4)">${flameTongue(FLAME_COLORS[2])}</g></g>`
    : '';
  return `${loop(23.9)}${loop(67.9)}${head}${box(0, 14, 104, 104, 24, S.lineShade)}${box(0, 14, 104, 96, 24, S.line)}${eyes(mood, lookX, lookY)}`;
}

export function kayoSvg({ mood = 'calm', item = 'none', lookX = 0, lookY = 0, tilt = 0, frame }: KayoLook): string {
  const art = ITEMS[item];
  const { x, y, w, h } = kayoBox(frame, item);
  return (
    `<svg viewBox="${x} ${y} ${w} ${h}">${art.back ?? ''}` +
    `<g transform="rotate(${tilt} 52 118)">${loop(23.9)}${art.hat ? '' : loop(67.9)}` +
    `${box(0, 14, 104, 104, 24, S.lineShade)}${box(0, 14, 104, 96, 24, S.line)}` +
    `${art.shade ? itemShade(art.shade) : ''}${eyes(mood, lookX, lookY)}${art.hat ?? ''}</g>${art.front ?? ''}</svg>`
  );
}
