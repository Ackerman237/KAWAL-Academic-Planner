/**
 * Satu huruf K yang berubah bentuk: K logo (bulat) -> K kata KAWAL (tegak).
 * Terdiri dari tiga goresan; tiap sudutnya digeser, jadi bentuknya mengalir tanpa memudar.
 * Satuan: satuan font `WORD`, titik nol di pojok kiri atas tinta huruf K.
 */
import { LOGO, WORD } from './logoMark.ts';

type Point = readonly [number, number];
interface Stroke {
  from: Point;
  to: Point;
}

/** Satuan kartu logo ke satuan font (tinggi K logo = tinggi K kata). */
const CARD_UNIT = WORD.kInk.h / 62;
const CARD_CENTER: Point = [LOGO.card.x + LOGO.card.w / 2, LOGO.card.y + LOGO.card.h / 2];
/** Tebal goresan di kartu: sebagian besar dari garis tepi membulat, sisanya badan goresan. */
const ROUND = 13;
const BODY = 1.3;

const fromCard = (x: number, y: number): Point => [
  WORD.kInk.w / 2 + (x - CARD_CENTER[0]) * CARD_UNIT,
  WORD.kInk.h / 2 + (y - CARD_CENTER[1]) * CARD_UNIT,
];

/** Lima sudut goresan: kiri awal, kiri akhir, kanan akhir, kanan awal, tengah awal. */
function corners({ from, to }: Stroke, dir: Point): number[] {
  const nx = dir[1] * BODY;
  const ny = -dir[0] * BODY;
  const list = [
    fromCard(from[0] + nx, from[1] + ny),
    fromCard(to[0] + nx, to[1] + ny),
    fromCard(to[0] - nx, to[1] - ny),
    fromCard(from[0] - nx, from[1] - ny),
    fromCard(from[0], from[1]),
  ];
  return list.flatMap((p) => [p[0], p[1]]);
}

const UP: Point = [0.68, -0.73];
const DOWN: Point = [0.66, 0.75];

const LOGO_SHAPE = [
  corners({ from: [37, 43.7], to: [37, 88.3] }, [0, 1]),
  corners({ from: [45, 66.5], to: [66.8, 43.2] }, UP),
  corners({ from: [46, 65], to: [67, 88.8] }, DOWN),
];
/** Sudut yang sama pada huruf K kata KAWAL (lihat `WORD.letters[0]`). */
const WORD_SHAPE = [
  [144.4, 0, 144.4, 720.1, 0, 720.1, 0, 0, 72, 0],
  [144.4, 322.9, 406.5, 0, 580.8, 0, 283.7, 356.9, 144.4, 399.2],
  [283.7, 356.9, 589.1, 720.1, 406.5, 720.1, 144.4, 399.2, 144.4, 345],
];

/** `word`: 0 = K logo, 1 = K kata. */
export function kPath(word: number): { d: string; strokeWidth: number } {
  'worklet';
  let d = '';
  for (let s = 0; s < 3; s++) {
    const from = LOGO_SHAPE[s]!;
    const to = WORD_SHAPE[s]!;
    for (let i = 0; i < 10; i++) {
      const v = from[i]! + (to[i]! - from[i]!) * word;
      d += `${i === 0 ? 'M' : i % 2 ? ' ' : 'L'}${v.toFixed(1)}`;
    }
    d += 'Z';
  }
  const round = ROUND * CARD_UNIT;
  return { d, strokeWidth: round + (WORD.soften - round) * word };
}
