import { StyleSheet } from 'react-native';
import { KAWAL_ALARM, KAWAL_FONTS, KAWAL_SPACE, KAWAL_STORY as S, KAWAL_TEXT } from '../../theme/tokens.ts';

export const storyStyles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000 },
  fill: StyleSheet.absoluteFillObject,
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: KAWAL_ALARM.screen.bg },
  absolute: { position: 'absolute' },
  edge: { position: 'absolute', top: 0, bottom: 0 },
  centered: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },

  segment: { position: 'absolute', left: 0, top: 0, backgroundColor: S.line },
  anchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  thread: { position: 'absolute', left: -1, top: 0, width: 2, height: 1, backgroundColor: S.line },
  pin: { position: 'absolute', backgroundColor: S.line },
  tag: { position: 'absolute', top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  tagText: { fontFamily: KAWAL_FONTS.bodySemiBold, color: S.tagInk },
  bubbleTail: { position: 'absolute', backgroundColor: S.tag.meeting, transform: [{ rotate: '45deg' }] },

  topLink: { position: 'absolute', right: KAWAL_SPACE.s20 },
  skip: { height: S.skipHeight, justifyContent: 'center' },
  skipText: { ...KAWAL_TEXT.buttonSmall, color: S.text, opacity: S.skipOpacity },

  caption: {
    fontFamily: KAWAL_FONTS.title,
    color: S.text,
    opacity: S.captionOpacity,
    textAlign: 'center',
    paddingHorizontal: KAWAL_SPACE.s20,
  },
  hour: { position: 'absolute', textAlign: 'center', fontFamily: KAWAL_FONTS.bodySemiBold, color: S.text, opacity: S.hourOpacity },
  dayBox: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: KAWAL_FONTS.bodySemiBold, color: KAWAL_ALARM.screen.bg },
  tagline: { fontFamily: KAWAL_FONTS.bodyMedium, color: S.text, opacity: S.taglineOpacity },
  button: { alignItems: 'center', justifyContent: 'center', backgroundColor: S.line },
  buttonText: { fontFamily: KAWAL_FONTS.bodySemiBold, color: KAWAL_ALARM.screen.bg },
  lowerLink: { fontFamily: KAWAL_FONTS.bodyMedium, color: S.text, opacity: S.skipOpacity },
});
