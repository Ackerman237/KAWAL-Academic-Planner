/** Gambar yang dikirim ke widget sebagai SVG. `currentColor` diwarnai di sisi Android. */
import type { FlameCell } from '../domain/flame.ts';
import type { FrameId, RingId } from '../domain/avatarFrame.ts';
import { cellSvg, flameIconSvg, type CellArt, type FlameTone } from './flameArt.ts';
import { fitFrame, frameSvg } from './frameArt.ts';
import { kayoSvg } from './kayoArt.ts';
import { KAWAL_FRAME } from './tokens.ts';

const icon = (body: string) =>
  `<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

/** Bentuk yang sama dengan ikon Lucide di menu Tambah (SquareCheck, FlaskConical, FilePen, User). */
const ICONS = {
  task: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>'),
  practicum: icon(
    '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>'
  ),
  exam: icon(
    '<path d="M12.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v9.5"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M13.378 15.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>'
  ),
  personal: icon('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  plus: icon('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  check: icon('<path d="M20 6 9 17l-5-5"/>'),
  calendar: icon('<path d="M8 2v4"/><path d="M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/>'),
};

const CELLS: Record<FlameCell, CellArt> = {
  lit: 'lit', spark: 'spark', rest: 'rest', shield: 'shield', missed: 'missed', today: 'open', future: 'open', none: 'open',
};

export function widgetArt(tone: FlameTone, mutedLight: string, mutedDark: string) {
  const cells = (muted: string) =>
    Object.fromEntries(Object.entries(CELLS).map(([cell, kind]) => [cell, cellSvg(kind, tone, muted)]));
  return {
    kayoCalm: kayoSvg({ mood: 'calm', frame: 'bust' }),
    kayoHappy: kayoSvg({ mood: 'happy', frame: 'bust' }),
    kayoEager: kayoSvg({ mood: 'eager', frame: 'bust' }),
    kayoSleepy: kayoSvg({ mood: 'sleepy', frame: 'bust' }),
    kayoAdd: kayoSvg({ mood: 'eager', item: 'plus', frame: 'snug' }),
    flame: flameIconSvg(tone),
    flameOff: flameIconSvg('off'),
    cellsLight: cells(mutedLight),
    cellsDark: cells(mutedDark),
    ...ICONS,
  };
}

/** Letak foto dan dua lapis bingkainya di kotak 100 x 100. */
export function widgetFrame(id: FrameId, ring: RingId) {
  const { photo, left, top } = fitFrame(id, ring, 100, 100);
  return {
    photo,
    left,
    top,
    layer: (photo * KAWAL_FRAME.box) / KAWAL_FRAME.photo,
    back: frameSvg(id, 'back', ring) ?? '',
    front: frameSvg(id, 'front', ring) ?? '',
  };
}
