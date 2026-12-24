import { LOGO, WORD } from './logoMark.ts';
import { DAILY_LAYOUT as L } from './splashDaily.ts';
import { SPLASH_FRAME, mix } from './splashTimeline.ts';

/** Ruang di atas huruf kapital agar lengkung atas glif tidak terpotong. */
export const GLYPH_PAD = 60;

/** Ukuran logo K kalender dan kata KAWAL di layar, dipakai kedua splash. */
export function logoWordLayout(
  width: number,
  height: number,
  wordCenterY: number,
  logo: { width: number; left: number; top: number } = { width: L.logoWidth, left: L.logoLeft, top: L.logoTop }
) {
  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const logoW = logo.width * u;
  const unit = logoW / LOGO.width;
  const logoH = LOGO.height * unit;
  const logoLeft = logo.left * u;
  const logoTop = frameTop + logo.top * u;
  const cardCenterDy = (LOGO.card.y + LOGO.card.h / 2) * unit - logoH / 2;

  // Satuan font ke piksel.
  const em = (L.wordSize * u) / WORD.unitsPerEm;
  const wordW = WORD.width * em;
  const wordH = (WORD.capHeight + GLYPH_PAD * 2) * em;
  const wordLeft = (width - wordW) / 2;
  const wordTop = frameTop + wordCenterY * u - (WORD.capHeight / 2 + GLYPH_PAD) * em;

  // Huruf K kata: posisi awalnya persis menimpa K di kartu.
  const kInkCenterX = wordLeft + (WORD.kInk.x + WORD.kInk.w / 2) * em;
  const kInkCenterY = wordTop + (GLYPH_PAD + WORD.kInk.y + WORD.kInk.h / 2) * em;

  return {
    u,
    frameTop,
    logoBox: { left: logoLeft, top: logoTop, width: logoW, height: logoH },
    logoW,
    cardCenterDy,
    em,
    wordSize: L.wordSize * u,
    wordBox: { left: wordLeft, top: wordTop, width: wordW, height: wordH },
    k: {
      fromScale: (62 * unit) / (WORD.kInk.h * em),
      fromX: logoLeft + (LOGO.card.x + LOGO.card.w / 2) * unit - kInkCenterX,
      fromY: logoTop + (LOGO.card.y + LOGO.card.h / 2) * unit - kInkCenterY,
      dx: kInkCenterX - (wordLeft + wordW / 2),
      dy: kInkCenterY - (wordTop + wordH / 2),
    },
  };
}

export type LogoWordLayout = ReturnType<typeof logoWordLayout>;

/** Geser dan skala huruf K dari tengah kartu (p = 0) ke tempatnya dalam kata (p = 1). */
export function kFlight(p: number, k: LogoWordLayout['k']) {
  'worklet';
  return { x: mix(k.fromX, 0, p), y: mix(k.fromY, 0, p), scale: mix(k.fromScale, 1, p) };
}

/** Letak huruf ke-`index` (1..4) terhadap tengah kata, sebagai tumpuan penyetnya. */
export function letterPivot(index: number, layout: LogoWordLayout) {
  const letter = WORD.letters[index]!;
  return {
    dx: (letter.x + letter.advance / 2) * layout.em - layout.wordBox.width / 2,
    dy: (WORD.capHeight / 2) * layout.em,
  };
}
