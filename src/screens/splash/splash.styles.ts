import { StyleSheet } from 'react-native';
import { LIGHT_COLORS, TYPOGRAPHY } from '../../theme/tokens.ts';

/**
 * Splash selalu memakai palet terang resmi merek (tidak ikut mode gelap), sama seperti papan
 * desain di design-refs/splash/. Ukuran yang bergantung layar dihitung di komponen dari bingkai
 * 390x844; di sini hanya bagian yang tetap.
 */
export const SPLASH_COLORS = {
  paper: LIGHT_COLORS.paper,
  ink: LIGHT_COLORS.ink,
  primary: LIGHT_COLORS.primary,
  periwinkle: LIGHT_COLORS.periwinkle,
  lilac: LIGHT_COLORS.course.lilac,
  coral: LIGHT_COLORS.coral,
  white: LIGHT_COLORS.surfacePure,
  inkSoft: LIGHT_COLORS.inkSoft,
} as const;

export const SPLASH_FONTS = TYPOGRAPHY.fonts;

export const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
  },
  paper: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_COLORS.paper,
  },
  dark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_COLORS.ink,
  },
  // Di bawah lapisan splash (root, zIndex 1000), di atas layar aplikasi.
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: SPLASH_COLORS.ink,
    zIndex: 999,
    elevation: 999,
  },
  absolute: {
    position: 'absolute',
  },
  measure: {
    position: 'absolute',
    left: 0,
    top: 0,
    opacity: 0,
  },
  display: {
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.display,
    includeFontPadding: false,
  },
  // --- Buka harian (G) ---
  dailyRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  clip: {
    overflow: 'hidden',
  },
  // --- Cerita (E) ---
  caption: {
    textAlign: 'center',
  },
  boxShadow: {
    position: 'absolute',
    backgroundColor: SPLASH_COLORS.ink,
  },
  boxBody: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderColor: SPLASH_COLORS.ink,
    overflow: 'hidden',
  },
  boxAlert: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderColor: SPLASH_COLORS.coral,
  },
  cardRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  blockCol: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.bodyBold,
  },
  sub: {
    color: SPLASH_COLORS.inkSoft,
    fontFamily: SPLASH_FONTS.bodyMedium,
  },
  subInk: {
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.bodyMedium,
  },
  badge: {
    borderColor: SPLASH_COLORS.ink,
    color: SPLASH_COLORS.ink,
    fontFamily: SPLASH_FONTS.bodyBold,
  },
  clashBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    position: 'absolute',
    left: 0,
    backgroundColor: SPLASH_COLORS.ink,
  },
  centerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagWord: {
    color: SPLASH_COLORS.inkSoft,
    fontFamily: SPLASH_FONTS.bodyMedium,
  },
  hint: {
    textAlign: 'center',
    color: SPLASH_COLORS.inkSoft,
    fontFamily: SPLASH_FONTS.bodyMedium,
  },
  band: {
    position: 'absolute',
    top: 0,
    borderColor: SPLASH_COLORS.ink,
  },
});
