/**
 * Langkah tutorial penggunaan pertama kali (mengacu Stitch "Beranda (Mode Tutorial)").
 * Satu langkah = satu fitur, teks singkat dari i18n `tutorial.<id>.title|body`.
 *
 * Dua jenis langkah:
 * - `button`: pengguna menekan "Lanjut" di kartu.
 * - `route` / `menuOpen`: pengguna harus menekan elemen aslinya (tab atau tombol +),
 *   lalu tutorial maju otomatis.
 */
export type TutorialHole = 'tab-agenda' | 'tab-tasks' | 'tab-courses' | 'fab';

export type TutorialAdvance =
  | { type: 'button' }
  | { type: 'route'; match: string }
  | { type: 'menuOpen' };

export interface TutorialStep {
  id: 'home' | 'header' | 'agenda' | 'add' | 'menu' | 'tasks' | 'courses';
  /** Posisi kartu: bawah (menunjuk tab bar) atau atas. */
  placement: 'top' | 'bottom';
  /** Posisi panah terhadap lebar layar (0..1); kosong = ikut posisi lubang, atau tanpa panah. */
  arrowX: number | null;
  /** Elemen yang dibiarkan terang dan bisa ditekan. */
  hole?: TutorialHole;
  advance: TutorialAdvance;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'home', placement: 'bottom', arrowX: 0.1, advance: { type: 'button' } },
  { id: 'header', placement: 'top', arrowX: 0.85, advance: { type: 'button' } },
  {
    id: 'agenda',
    placement: 'bottom',
    arrowX: null,
    hole: 'tab-agenda',
    advance: { type: 'route', match: '/calendar' },
  },
  { id: 'add', placement: 'bottom', arrowX: null, hole: 'fab', advance: { type: 'menuOpen' } },
  { id: 'menu', placement: 'top', arrowX: null, advance: { type: 'button' } },
  {
    id: 'tasks',
    placement: 'bottom',
    arrowX: null,
    hole: 'tab-tasks',
    advance: { type: 'route', match: '/tasks' },
  },
  {
    id: 'courses',
    placement: 'bottom',
    arrowX: null,
    hole: 'tab-courses',
    advance: { type: 'route', match: '/courses' },
  },
];

export interface TutorialRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const TAB_SLOT: Record<Exclude<TutorialHole, 'fab'>, number> = {
  'tab-agenda': 1,
  'tab-tasks': 3,
  'tab-courses': 4,
};
const TAB_SLOT_COUNT = 5;

/**
 * Persegi lubang (koordinat layar) untuk elemen yang harus ditekan.
 * Tab bar dibagi 5 kolom sama lebar (Beranda, Agenda, tombol +, Tugas, Mata Kuliah).
 */
export function getTutorialHole(
  hole: TutorialHole,
  screenWidth: number,
  screenHeight: number,
  navHeight: number,
  fabCenterFromBottom: number,
  fabSize: number
): TutorialRect {
  if (hole === 'fab') {
    return {
      x: (screenWidth - fabSize) / 2,
      y: screenHeight - fabCenterFromBottom - fabSize / 2,
      width: fabSize,
      height: fabSize,
    };
  }
  const slot = screenWidth / TAB_SLOT_COUNT;
  return {
    x: TAB_SLOT[hole] * slot,
    y: screenHeight - navHeight,
    width: slot,
    height: navHeight,
  };
}
