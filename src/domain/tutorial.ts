/** Elemen layar yang bisa disorot tur atau ditunjuk gelembung tips. */
export type TutorialTargetId =
  | 'home-mission'
  | 'home-cards'
  | 'home-empty'
  | 'home-avatar'
  | 'tab-home'
  | 'tab-agenda'
  | 'tab-tasks'
  | 'tab-courses'
  | 'courses-add'
  | 'fab'
  | 'add-menu'
  | 'calendar-month'
  | 'calendar-today'
  | 'calendar-agenda'
  | 'tasks-list'
  | 'tasks-tabs';

export type TourStepId = 'home' | 'courses' | 'add' | 'calendar' | 'tasks' | 'profile';

export const TOUR_STEPS: readonly TourStepId[] = ['home', 'courses', 'add', 'calendar', 'tasks', 'profile'];

export interface TourView {
  /** Rute yang dibuka, dan alamat yang terbaca setelah terbuka. */
  route: string;
  path: string;
  /** Yang pertama ada di layar yang disorot. */
  targets: readonly TutorialTargetId[];
  /** Menunggu pengguna mengetuk elemen aslinya, tanpa tombol Lanjut. */
  tap?: boolean;
  /** Elemennya boleh ditekan, tetapi Lanjut tetap ada. */
  touchable?: boolean;
  /** Menu tambah dibuka oleh tur. */
  opensMenu?: boolean;
}

export interface TourState {
  hasCourses: boolean;
  menuOpen: boolean;
}

const HOME = { route: '/(tabs)', path: '/' } as const;

/** Bentuk langkah menurut data: pengguna baru dan yang mengulang tur melihat sasaran berbeda. */
export function tourView(id: TourStepId, { hasCourses, menuOpen }: TourState): TourView {
  switch (id) {
    case 'home':
      return { ...HOME, targets: ['home-mission', 'home-cards', 'home-empty'] };
    case 'courses':
      return hasCourses
        ? { ...HOME, targets: ['tab-courses'] }
        : { route: '/(tabs)/courses', path: '/courses', targets: ['courses-add'], tap: true };
    case 'add':
      if (!hasCourses) return { ...HOME, targets: ['add-menu'], opensMenu: true };
      return menuOpen ? { ...HOME, targets: ['add-menu'] } : { ...HOME, targets: ['fab'], touchable: true };
    case 'calendar':
      return { route: '/(tabs)/calendar', path: '/calendar', targets: ['calendar-month'] };
    case 'tasks':
      return { route: '/(tabs)/tasks', path: '/tasks', targets: ['tasks-list'] };
    case 'profile':
      return { ...HOME, targets: ['home-avatar'] };
  }
}

/** Kunci teks di `tutorial.steps`. */
export function tourTextKey(target: TutorialTargetId, hasCourses: boolean): string {
  return target === 'add-menu' && hasCourses ? 'add-menu-open' : target;
}

export interface TutorialRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialHighlight extends TutorialRect {
  radius: number;
}

export interface SpotlightSizes {
  pad: number;
  fabPad: number;
  tab: number;
  cardRadius: number;
}

function inflate(r: TutorialRect, by: number): TutorialRect {
  return { x: r.x - by, y: r.y - by, width: r.width + by * 2, height: r.height + by * 2 };
}

function circle(r: TutorialRect, size: number): TutorialHighlight {
  return {
    x: r.x + r.width / 2 - size / 2,
    y: r.y + r.height / 2 - size / 2,
    width: size,
    height: size,
    radius: size / 2,
  };
}

/** Lubang sorotan mengikuti bentuk elemen: lingkaran, kapsul, atau kartu membulat. */
export function spotlightHole(id: TutorialTargetId, rect: TutorialRect, sizes: SpotlightSizes): TutorialHighlight {
  if (id === 'fab') return circle(rect, Math.max(rect.width, rect.height) + sizes.fabPad * 2);
  if (id === 'home-avatar') return circle(rect, Math.max(rect.width, rect.height) + sizes.pad * 2);
  if (id.startsWith('tab-')) {
    // Tab yang sedang terpilih lebih lebar: kapsul, bukan lingkaran.
    const width = Math.max(sizes.tab, rect.width + sizes.pad * 2);
    return { ...circle(rect, sizes.tab), x: rect.x + rect.width / 2 - width / 2, width };
  }
  const box = inflate(rect, sizes.pad);
  const radius = id === 'courses-add' ? box.height / 2 : sizes.cardRadius + sizes.pad;
  return { ...box, radius: Math.min(radius, box.width / 2, box.height / 2) };
}

export interface Placement {
  side: 'below' | 'above';
  top: number;
  left: number;
  /** Titik tengah ekor, dari tepi kiri kartu. */
  tail: number;
}

interface PlacementInput {
  hole: TutorialRect;
  card: { width: number; height: number };
  screen: { width: number; height: number };
  /** Bagian atas dan bawah layar yang tidak boleh ditutupi. */
  insets: { top: number; bottom: number };
  gap: number;
  margin: number;
  tailInset: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** Kartu di bawah sasaran kalau muat, kalau tidak di atasnya; selalu utuh di dalam layar. */
export function placeCard({ hole, card, screen, insets, gap, margin, tailInset }: PlacementInput): Placement {
  const roomBelow = screen.height - insets.bottom - (hole.y + hole.height + gap);
  const roomAbove = hole.y - gap - insets.top;
  const below = roomBelow >= card.height || roomBelow >= roomAbove;
  const top = below ? hole.y + hole.height + gap : hole.y - gap - card.height;
  const center = hole.x + hole.width / 2;
  const left = clamp(center - card.width / 2, margin, screen.width - margin - card.width);
  return {
    side: below ? 'below' : 'above',
    top: clamp(top, insets.top, screen.height - insets.bottom - card.height),
    left,
    tail: clamp(center - left, tailInset, card.width - tailInset),
  };
}

/** Tirai satu lapis dengan lubang sungguhan (dipakai dengan aturan isi "evenodd"). */
export function scrimPath(width: number, height: number, hole?: TutorialHighlight | null): string {
  const full = `M0 0H${width}V${height}H0Z`;
  if (!hole) return full;
  const { x, y, width: w, height: h, radius: r } = hole;
  const arc = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return (
    `${full}M${x + r} ${y}H${x + w - r}${arc(r, r)}V${y + h - r}${arc(-r, r)}` +
    `H${x + r}${arc(-r, -r)}V${y + r}${arc(r, -r)}Z`
  );
}
