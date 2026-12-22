import type { ColorPalette } from './tokens.ts';

export interface TagColors {
  bg: string;
  fg: string;
}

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
