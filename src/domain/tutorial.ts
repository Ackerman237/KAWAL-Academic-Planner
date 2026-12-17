import { FAB } from '../theme/tokens.ts';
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
  | 'fab'
  | 'add-menu';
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
  /** Layar yang dibuka otomatis saat langkah ini tampil, agar latar sesuai penjelasan. */
  screen?: string;
  advance: TutorialAdvance;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'home', placement: 'bottom', target: 'tab-home', screen: '/(tabs)', advance: { type: 'button' } },
  { id: 'header', placement: 'top', target: 'home-actions', advance: { type: 'button' } },
  {
    id: 'agenda',
    placement: 'bottom',
    target: 'tab-agenda',
    screen: '/(tabs)/calendar',
    advance: { type: 'button' },
  },
  { id: 'add', placement: 'bottom', target: 'fab', advance: { type: 'menuOpen' } },
  { id: 'menu', placement: 'bottom', target: 'add-menu', advance: { type: 'button' } },
  {
    id: 'tasks',
    placement: 'bottom',
    target: 'tab-tasks',
    screen: '/(tabs)/tasks',
    advance: { type: 'button' },
  },
  {
    id: 'courses',
    placement: 'bottom',
    target: 'tab-courses',
    screen: '/(tabs)/courses',
    advance: { type: 'button' },
  },
];
/** Langkah yang meminta pengguna menekan elemen aslinya (sasaran dibiarkan bisa ditekan). */
export function isTapStep(step: TutorialStep): boolean {
  return step.advance.type !== 'button';
}

export interface TutorialRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialHighlight extends TutorialRect {
  /** Radius sudut; mengikuti bentuk elemen (lingkaran, kapsul, atau persegi sangat membulat). */
  radius: number;
}

export interface TargetGeometry {
  /** Area yang dibiarkan terang dan (pada langkah tekan) bisa ditekan; panah menunjuk pusatnya. */
  hole: TutorialRect;
  /** Sorotan terisi yang mengikuti bentuk elemen. */
  highlight: TutorialHighlight;
}

function inflate(r: TutorialRect, byX: number, byY: number = byX): TutorialRect {
  return { x: r.x - byX, y: r.y - byY, width: r.width + byX * 2, height: r.height + byY * 2 };
}

/** Kapsul/lingkaran: radius setengah sisi terpendek. */
function capsule(r: TutorialRect): TutorialHighlight {
  return { ...r, radius: Math.min(r.width, r.height) / 2 };
}

/**
 * Bentuk sorotan per elemen, dihitung dari ukuran ASLI elemen (hasil ukur), tidak kaku:
 * - tombol + : lingkaran tepat mengelilingi tombol
 * - tab      : kapsul membungkus ikon dan label (area tekan tetap seluruh kolom tab)
 * - header   : kotak bersudut kecil mengelilingi kelompok tombol
 * - menu     : persegi sangat membulat mengelilingi kartu menu
 */
export function getTargetGeometry(id: TutorialTargetId, raw: TutorialRect): TargetGeometry {
  switch (id) {
    case 'fab': {
      // Bayangan keras tombol (ke kanan-bawah) ikut dibungkus agar bulatan terlihat pas
      const shadow = FAB.shadowOffset;
      const size = Math.max(raw.width, raw.height) + shadow + 12;
      const box = {
        x: raw.x + raw.width / 2 + shadow / 2 - size / 2,
        y: raw.y + raw.height / 2 + shadow / 2 - size / 2,
        width: size,
        height: size,
      };
      return { hole: box, highlight: capsule(box) };
    }
    case 'home-actions': {
      // Tombol header berbentuk kotak membulat: sorotan agak kotak, sudut kecil (tidak tajam)
      const box = inflate(raw, 6);
      return { hole: box, highlight: { ...box, radius: 14 } };
    }
    case 'add-menu': {
      const box = inflate(raw, 4);
      return { hole: box, highlight: { ...box, radius: 18 } };
    }
    default:
      // Kolom tab: sorot membungkus ikon + label (selebar isi, setinggi tombol), bukan seluruh kolom.
      return { hole: raw, highlight: capsule(inflate(raw, -8, 2)) };
  }
}