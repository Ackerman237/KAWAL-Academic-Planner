import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, hero, onboarding: ob, radius, returning, size, space, text } = kawal;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { flexGrow: 1, paddingHorizontal: space.s20, paddingTop: ob.top, paddingBottom: space.s24 },
    header: {
      alignItems: 'center',
      justifyContent: 'flex-end',
      overflow: 'hidden',
      backgroundColor: hero.bg,
      borderBottomLeftRadius: radius.lg,
      borderBottomRightRadius: radius.lg,
    },
    pattern: { position: 'absolute', opacity: returning.patternOpacity },
    back: {
      position: 'absolute',
      left: space.s20,
      width: size.touch,
      height: size.touch,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: { color: kawal.story.text },
    intro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.s24 },
    title: { ...text.sectionTitle, fontSize: ob.titleSize, color: colors.text, textAlign: 'center' },
    subtitle: { ...text.subtitle, color: colors.textMuted, textAlign: 'center', marginTop: ob.subtitleGap },
    actions: { gap: space.s12 },
    note: { ...text.label, color: colors.textMuted, textAlign: 'center' },
    link: { alignSelf: 'center', minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.s16 },
    linkText: { ...text.buttonSmall, color: colors.textMuted },
  });
};
