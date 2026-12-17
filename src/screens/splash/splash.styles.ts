import { StyleSheet } from 'react-native';
import { LIGHT_COLORS, TYPOGRAPHY } from '../../theme/tokens.ts';

/**
 * Splash selalu memakai palet terang resmi merek (emblem tidak ikut berubah saat mode gelap),
 * sama seperti design-refs/svg/kawal-splash-*.svg. Semua ukuran dihitung dari satuan viewBox
 * 1080x1920 di SplashScreen.tsx, di sini hanya bagian yang tidak bergantung ukuran layar.
 */
export const SPLASH_COLORS = {
  paper: LIGHT_COLORS.paper,
  ink: LIGHT_COLORS.ink,
  primary: LIGHT_COLORS.primary,
  periwinkle: LIGHT_COLORS.periwinkle,
  coral: LIGHT_COLORS.coral,
  white: LIGHT_COLORS.surfacePure,
  tagline: LIGHT_COLORS.inkSoft,
} as const;

export const SPLASH_FONTS = TYPOGRAPHY.fonts;

export const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
    overflow: 'hidden',
  },
  swipe: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_COLORS.paper,
    overflow: 'hidden',
  },
  band: {
    ...StyleSheet.absoluteFillObject,
    borderTopWidth: 4,
    borderColor: SPLASH_COLORS.ink,
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
  clipBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  letter: {
    position: 'absolute',
    textAlign: 'center',
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.headline,
    fontWeight: '800',
  },
  pillShadow: {
    position: 'absolute',
    backgroundColor: SPLASH_COLORS.ink,
  },
  pillBody: {
    position: 'absolute',
    backgroundColor: SPLASH_COLORS.primary,
    borderColor: SPLASH_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.bodyBold,
    textAlign: 'center',
  },
  tagline: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    color: SPLASH_COLORS.tagline,
    fontFamily: SPLASH_FONTS.bodyMedium,
  },
});
