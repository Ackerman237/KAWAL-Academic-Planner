import { StyleSheet } from 'react-native';
import { KAWAL_ALARM, KAWAL_SPACE, KAWAL_STORY as S, type AppTheme } from '../../theme/tokens.ts';

export const storyStyles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000 },
  fill: StyleSheet.absoluteFillObject,
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: KAWAL_ALARM.screen.bg },
  absolute: { position: 'absolute' },
  edge: { position: 'absolute', top: 0, bottom: 0 },
  centered: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },

  band: { position: 'absolute' },
  anchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  pin: { position: 'absolute', backgroundColor: S.line },
  pivotPin: { backgroundColor: S.tool.ink },
  tag: { position: 'absolute', top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  bubbleTail: { position: 'absolute', backgroundColor: S.tag.meeting, transform: [{ rotate: '45deg' }] },

  topLink: { position: 'absolute', right: KAWAL_SPACE.s20 },
  skip: { height: S.skipHeight, justifyContent: 'center' },

  hourBox: { position: 'absolute', alignItems: 'center' },
  button: { alignItems: 'center', justifyContent: 'center', backgroundColor: S.line },
});

/** Teks cerita mengikuti pilihan font di Tampilan. */
export const createStoryTextStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  tagText: { fontFamily: kawal.fonts.bodySemiBold, color: S.tagInk },
  skipText: { ...kawal.text.buttonSmall, color: S.text, opacity: S.skipOpacity },
  caption: {
    fontFamily: kawal.fonts.title,
    color: S.text,
    opacity: S.captionOpacity,
    textAlign: 'center',
    paddingHorizontal: KAWAL_SPACE.s20,
  },
  hour: { fontFamily: kawal.fonts.bodySemiBold, color: S.text, opacity: S.hourOpacity },
  tagline: { fontFamily: kawal.fonts.bodyMedium, color: S.text, opacity: S.taglineOpacity },
  buttonText: { fontFamily: kawal.fonts.bodySemiBold, color: KAWAL_ALARM.screen.bg },
  lowerLink: { fontFamily: kawal.fonts.bodyMedium, color: S.text, opacity: S.skipOpacity },
});
