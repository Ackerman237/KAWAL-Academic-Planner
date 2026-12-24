import { StyleSheet } from 'react-native';
import {
  KAWAL_ALARM,
  KAWAL_FONTS,
  KAWAL_ONBOARDING,
  KAWAL_RADIUS,
  KAWAL_SPACE,
  KAWAL_STORY as S,
  KAWAL_TEXT,
} from '../../theme/tokens.ts';

export const storyStyles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000, overflow: 'hidden' },
  fill: StyleSheet.absoluteFillObject,
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: KAWAL_ALARM.screen.bg },
  absolute: { position: 'absolute' },
  centered: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },

  header: { position: 'absolute', left: KAWAL_SPACE.s20, right: KAWAL_SPACE.s20 },
  progress: { flexDirection: 'row', gap: KAWAL_SPACE.s4 },
  segment: {
    flex: 1,
    height: KAWAL_ONBOARDING.segment,
    borderRadius: KAWAL_RADIUS.pill,
    overflow: 'hidden',
  },
  segmentTrack: { ...StyleSheet.absoluteFillObject, backgroundColor: S.text, opacity: 0.25 },
  segmentFill: { height: '100%', backgroundColor: S.line },
  skip: { alignSelf: 'flex-end', height: S.skipHeight, justifyContent: 'center' },
  skipText: { ...KAWAL_TEXT.buttonSmall, color: S.text, opacity: S.skipOpacity },

  caption: {
    fontFamily: KAWAL_FONTS.title,
    color: S.text,
    opacity: S.captionOpacity,
    textAlign: 'center',
    paddingHorizontal: KAWAL_SPACE.s20,
  },
  tag: { position: 'absolute', justifyContent: 'center', overflow: 'hidden' },
  tagDot: { position: 'absolute', backgroundColor: S.tagDot },
  tagText: { fontFamily: KAWAL_FONTS.bodySemiBold, color: S.tagInk },
  slot: { position: 'absolute', borderStyle: 'dashed', borderColor: S.line, opacity: S.slotOpacity },
  hour: { fontFamily: KAWAL_FONTS.bodySemiBold, color: S.text, opacity: S.hourOpacity },
  arrow: { fontFamily: KAWAL_FONTS.title, color: S.line, opacity: S.hourOpacity },
  ghost: { position: 'absolute', backgroundColor: S.line, opacity: S.ghostOpacity },
  dayBox: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: KAWAL_FONTS.bodySemiBold, color: KAWAL_ALARM.screen.bg },
  tagline: { fontFamily: KAWAL_FONTS.bodyMedium, color: S.text, opacity: S.taglineOpacity },
  button: { alignItems: 'center', justifyContent: 'center', backgroundColor: S.line },
  buttonText: { fontFamily: KAWAL_FONTS.bodySemiBold, color: KAWAL_ALARM.screen.bg },
  lowerSkip: { fontFamily: KAWAL_FONTS.bodyMedium, color: S.text, opacity: S.skipOpacity },
});
