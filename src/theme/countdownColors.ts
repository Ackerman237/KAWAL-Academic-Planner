import type { ColorPalette } from './tokens.ts';

export interface TagColors {
  /** Latar tag/kotak hitung mundur. */
  bg: string;
  /** Warna teks dan ikon di atas latar tersebut (selalu kontras di semua tema). */
  fg: string;
}

/**
 * Pasangan warna latar + teks untuk penanda hitung mundur.
 * Teks tidak boleh memakai `ink` di atas coral/primary/mint: di tema gelap `ink`
 * berwarna terang sehingga tidak terbaca di atas latar terang.
 */
export function countdownTagColors(
  colors: ColorPalette,
  colorKey: 'coral' | 'yellow' | 'mint',
  neutralBg: string = colors.surface,
): TagColors {
  switch (colorKey) {
    case 'coral':
      return { bg: colors.coral, fg: colors.onCoral };
    case 'yellow':
      return { bg: colors.primary, fg: colors.onPrimary };
    default:
      return neutralBg === colors.mint
        ? { bg: colors.mint, fg: colors.onMint }
        : { bg: neutralBg, fg: colors.ink };
  }
}
