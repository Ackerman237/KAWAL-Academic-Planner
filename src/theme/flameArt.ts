/**
 * Gambar Api Kayo. Acuannya bagian 6 `design-refs/kayo/contoh-pose.html`. Satuannya sama dengan badan
 * Kayo (104 x 118, telapak di y 118). Warnanya bagian dari gambar, jadi sama di semua palet dan mode.
 */
import type { FlameLook } from '../domain/flame.ts';
import { flameTongue } from './kayoArt.ts';
import { KAWAL_STORY as S } from './tokens.ts';

export type FlameTone = FlameLook['tone'] | 'off';
type Tones = readonly [string, string, string];

const TONES: Record<FlameTone, Tones> = {
  orange: ['#DF4B2A', '#F88A2E', '#FFE58E'],
  red: ['#B3203F', '#EE3F4C', '#FFC59B'],
  purple: ['#5B34A0', '#A05FDB', '#F1D9FF'],
  blue: ['#1F5F8C', '#4FA9D3', '#D9F4FF'],
  off: ['#8F9789', '#ABB2A4', '#C9CEC1'],
};
export const flameGlow = (tone: FlameTone) => TONES[tone][1];

export interface ArtBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
const svg = ({ x, y, w, h }: ArtBox, body: string) => `<svg viewBox="${x} ${y} ${w} ${h}">${body}</svg>`;
const stroke = (d: string, color: string, width: number) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const AURA =
  'M-48 4C-80 2-88-28-74-56C-73-44-66-38-61-41C-73-68-68-94-52-114C-53-98-46-90-39-93C-43-122-27-148-10-170C-11-148-2-134 9-127C11-139 18-149 29-154C26-136 34-119 45-103C51-107 55-114 56-123C71-100 74-74 66-50C72-51 77-57 79-66C90-36 80 2 48 4Z';
/** Titik 0,0 = tengah bawah aura. */
export const AURA_BOX: ArtBox = { x: -100, y: -212, w: 200, h: 220 };
export const AURA_LAYERS = [1, 0.9, 0.79] as const;

/** Satu dari tiga lapis aura; ukurannya sudah masuk ke gambar supaya tepinya tetap tajam. */
export function auraSvg({ tone, height }: Pick<FlameLook, 'height'> & { tone: FlameTone }, layer: number): string {
  const size = AURA_LAYERS[layer] ?? 1;
  const width = size * (0.8 + height * 0.2);
  return svg(AURA_BOX, `<g transform="scale(${width} ${size * height})"><path d="${AURA}" fill="${TONES[tone][layer]}"/></g>`);
}

const tongue = (tone: FlameTone) => {
  const [outer, middle, inner] = TONES[tone];
  return `${flameTongue(outer)}<g transform="translate(1 1) scale(.7)">${flameTongue(middle)}</g><g transform="translate(1 1) scale(.4)">${flameTongue(inner)}</g>`;
};

/** Lidah kecil di depan kaki Kayo. */
export const FRONT_BOX: ArtBox = { x: -24, y: 92, w: 152, h: 32 };
export const frontFlamesSvg = (tone: FlameTone) =>
  svg(
    FRONT_BOX,
    ([[-1, 0.42, -8], [15, 0.26, -4], [90, 0.28, 5], [106, 0.44, 9]] as const)
      .map(([x, size, tilt]) => `<g transform="translate(${x} 121) rotate(${tilt}) scale(${size})">${tongue(tone)}</g>`)
      .join('')
  );

/** Percik yang naik; letaknya diatur komponennya. */
export const SPARK_BOX: ArtBox = { x: -6, y: -8, w: 12, h: 14 };
export const sparkSvg = (tone: FlameTone) => svg(SPARK_BOX, `<path d="M0-7Q5 0 0 5Q-5 0 0-7Z" fill="${TONES[tone][1]}"/>`);

export const BOLT_BOXES: readonly ArtBox[] = [{ x: -36, y: 41, w: 21, h: 42 }, { x: 117, y: 17, w: 22, h: 46 }];
const BOLTS = ['M-20 46L-30 60L-20 62L-31 78', 'M122 22L133 38L123 40L134 58'];
export const boltSvg = (tone: FlameTone, i: number) =>
  svg(BOLT_BOXES[i]!, stroke(BOLTS[i]!, TONES[tone][0], 6) + stroke(BOLTS[i]!, TONES[tone][2], 2.8));

export const SHADOW_BOX: ArtBox = { x: -24, y: 112, w: 152, h: 18 };
export const shadowSvg = (tone: FlameTone) =>
  svg(
    SHADOW_BOX,
    tone === 'off'
      ? '<ellipse cx="52" cy="121" rx="58" ry="5" fill="#000" opacity=".13"/>'
      : `<ellipse cx="52" cy="121" rx="74" ry="7" fill="${flameGlow(tone)}" opacity=".28"/>`
  );

/** Gelombang di lantai saat api baru menyala. */
export const RING_BOX: ArtBox = { x: -68, y: 80, w: 240, h: 64 };
export const ringSvg = (tone: FlameTone) =>
  svg(RING_BOX, `<ellipse cx="52" cy="112" rx="116" ry="28" fill="none" stroke="${flameGlow(tone)}" stroke-width="5"/>`);

/** Yang ada di kepala Kayo tanpa aura: percikan, nyala abu-abu, atau asap bila hitungannya nol. */
export const HEAD_BOX: ArtBox = { x: 34, y: -18, w: 32, h: 40 };
export const headSvg = (kind: 'spark' | 'off' | 'smoke') =>
  svg(
    HEAD_BOX,
    kind === 'smoke'
      ? stroke('M49.5 14Q42.5 7 49.5 0T49.5 -14', '#9AA597', 4)
      : `<g transform="translate(49.5 19) scale(.62)">${tongue(kind === 'spark' ? 'orange' : 'off')}</g>`
  );

const SHIELD = 'M0-24L15-18V-7Q14 5 0 11Q-14 5-15-7V-18Z';
const shield = `<path d="${SHIELD}" fill="#33596A" transform="translate(0 2)"/><path d="${SHIELD}" fill="#5A93A6"/>${stroke('M-6-7L-1-2L7-12', S.paper, 3.5)}`;

/** Pelindung di samping Kayo saat ia menutup hari yang terlewat. */
export const SHIELD_BOX: ArtBox = { x: 86, y: 66, w: 52, h: 58 };
export const shieldSvg = () => svg(SHIELD_BOX, `<g transform="translate(112 104) scale(1.45)">${shield}</g>`);

export const FLAME_ICON_BOX: ArtBox = { x: -24, y: -52, w: 48, h: 57 };
export const flameIconSvg = (tone: FlameTone) => svg(FLAME_ICON_BOX, tongue(tone));

export const CELL_BOX: ArtBox = { x: -20, y: -32, w: 40, h: 42 };
export type CellArt = 'lit' | 'spark' | 'rest' | 'shield' | 'missed' | 'open';
/** Isi satu hari di deretan seminggu. */
export function cellSvg(kind: CellArt, tone: FlameTone, muted: string): string {
  switch (kind) {
    case 'lit':
      return svg(CELL_BOX, `<g transform="translate(-1 6) scale(.66)">${tongue(tone)}</g>`);
    case 'spark':
      return svg(CELL_BOX, `<g transform="translate(-1 -1) scale(.36)">${tongue('orange')}</g>`);
    case 'rest':
      return svg(CELL_BOX, '<path d="M6-24A13 13 0 1 0 12-2A11 11 0 0 1 6-24Z" fill="#7FA88B"/>');
    case 'shield':
      return svg(CELL_BOX, shield);
    case 'missed':
      return svg(CELL_BOX, stroke('M-6-8H6', muted, 3.5));
    default:
      return svg(CELL_BOX, `<circle cx="0" cy="-8" r="12" fill="none" stroke="${muted}" stroke-width="2.5"/>`);
  }
}
