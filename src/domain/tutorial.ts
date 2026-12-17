/**
 * Langkah tutorial penggunaan pertama kali (mengacu Stitch "Beranda (Mode Tutorial)").
 * Satu langkah = satu fitur, teks singkat. Teks diambil dari i18n `tutorial.<id>.title|body`.
 */
export type TutorialRoute = '/(tabs)' | '/(tabs)/calendar' | '/(tabs)/tasks' | '/(tabs)/courses';

export interface TutorialStep {
  id: 'home' | 'header' | 'agenda' | 'add' | 'tasks' | 'courses';
  /** Tab yang dibuka untuk langkah ini; kosong = tetap di layar sekarang. */
  route?: TutorialRoute;
  /** Posisi kartu: bawah (menunjuk tab bar) atau atas (menunjuk header). */
  placement: 'top' | 'bottom';
  /** Posisi panah terhadap lebar layar (0 = kiri, 1 = kanan). */
  arrowX: number;
  /** Tombol + tetap terang di atas latar gelap. */
  highlightFab?: boolean;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'home', route: '/(tabs)', placement: 'bottom', arrowX: 0.1 },
  { id: 'header', route: '/(tabs)', placement: 'top', arrowX: 0.85 },
  { id: 'agenda', route: '/(tabs)/calendar', placement: 'bottom', arrowX: 0.3 },
  { id: 'add', placement: 'bottom', arrowX: 0.5, highlightFab: true },
  { id: 'tasks', route: '/(tabs)/tasks', placement: 'bottom', arrowX: 0.7 },
  { id: 'courses', route: '/(tabs)/courses', placement: 'bottom', arrowX: 0.9 },
];
