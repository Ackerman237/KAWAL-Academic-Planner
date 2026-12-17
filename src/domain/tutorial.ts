/**
 * Langkah tutorial penggunaan pertama kali (mengacu Stitch "Beranda (Mode Tutorial)").
 * Satu langkah = satu fitur, teks singkat dari i18n `tutorial.<id>.title|body`.
 *
 * Dua jenis langkah:
 * - `button`: pengguna menekan "Lanjut" di kartu.
 * - `route` / `menuOpen`: pengguna harus menekan elemen aslinya (tab atau tombol +),
 *   lalu tutorial maju otomatis.
 *
 * Posisi sorotan/panah TIDAK dihitung dari perkiraan: diukur dari elemen aslinya
 * (lihat features/tutorial/tutorialTargets.ts).
 */
export type TutorialTargetId =
  | 'home-actions'
  | 'tab-home'
  | 'tab-agenda'
  | 'tab-tasks'
  | 'tab-courses'
  | 'fab';

export type TutorialAdvance =
  | { type: 'button' }
  | { type: 'route'; match: string }
  | { type: 'menuOpen' };

export interface TutorialStep {
  id: 'home' | 'header' | 'agenda' | 'add' | 'menu' | 'tasks' | 'courses';
  /** Posisi kartu terhadap elemen sasaran (atau terhadap layar bila tanpa sasaran). */
  placement: 'top' | 'bottom';
  /** Elemen asli yang disorot dan ditunjuk panah. */
  target?: TutorialTargetId;
  /** Posisi panah (0..1 lebar layar) bila tanpa sasaran; kosong = tanpa panah. */
  arrowX: number | null;
  advance: TutorialAdvance;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'home', placement: 'bottom', target: 'tab-home', arrowX: null, advance: { type: 'button' } },
  { id: 'header', placement: 'top', target: 'home-actions', arrowX: null, advance: { type: 'button' } },
  {
    id: 'agenda',
    placement: 'bottom',
    target: 'tab-agenda',
    arrowX: null,
    advance: { type: 'route', match: '/calendar' },
  },
  { id: 'add', placement: 'bottom', target: 'fab', arrowX: null, advance: { type: 'menuOpen' } },
  { id: 'menu', placement: 'top', arrowX: null, advance: { type: 'button' } },
  {
    id: 'tasks',
    placement: 'bottom',
    target: 'tab-tasks',
    arrowX: null,
    advance: { type: 'route', match: '/tasks' },
  },
  {
    id: 'courses',
    placement: 'bottom',
    target: 'tab-courses',
    arrowX: null,
    advance: { type: 'route', match: '/courses' },
  },
];

/** Langkah yang meminta pengguna menekan elemen aslinya (sasaran dibiarkan bisa ditekan). */
export function isTapStep(step: TutorialStep): boolean {
  return step.advance.type !== 'button';
}
