import { StyleSheet } from 'react-native';
import { KAWAL_ALARM } from '../../theme/tokens.ts';

/** Splash harian tetap hijau tua, juga di mode gelap. */
export const DAILY_COLORS = {
  bg: KAWAL_ALARM.screen.bg,
  accent: KAWAL_ALARM.screen.accent,
  cream: KAWAL_ALARM.screen.text,
  shadow: '#1B3027',
} as const;

export const dailyStyles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000, overflow: 'hidden' },
  fill: StyleSheet.absoluteFillObject,
  absolute: { position: 'absolute' },
  /** Latar sebelum splash siap, di bawah splash itu sendiri. */
  cover: { ...StyleSheet.absoluteFillObject, zIndex: 999, elevation: 999, backgroundColor: DAILY_COLORS.bg },
  card: { position: 'absolute', overflow: 'hidden', backgroundColor: DAILY_COLORS.accent },
  veil: StyleSheet.absoluteFillObject,
  /** Tirai splash buka pertama, terangkat menyingkap onboarding. */
  curtain: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: DAILY_COLORS.bg },
  page: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: DAILY_COLORS.bg },
  /** Perut lengkung di tepi bawah halaman. */
  belly: { position: 'absolute', left: 0, backgroundColor: DAILY_COLORS.bg },
  shadow: { position: 'absolute', backgroundColor: DAILY_COLORS.shadow },
  dust: { position: 'absolute', borderColor: DAILY_COLORS.cream },
  speed: { position: 'absolute', backgroundColor: DAILY_COLORS.accent },
});
