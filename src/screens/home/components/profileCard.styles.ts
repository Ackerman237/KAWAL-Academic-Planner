import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { border, colors, profile, radius, settings, shadows, space, text } = kawal;
  return StyleSheet.create({
    scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, opacity: profile.scrimOpacity },
    card: {
      position: 'absolute',
      right: space.s20,
      width: profile.width,
      gap: profile.gap,
      paddingHorizontal: profile.paddingX,
      paddingTop: space.s16,
      paddingBottom: space.s12,
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      ...shadows.popover,
    },
    identity: { alignItems: 'center', gap: profile.identityGap },
    avatar: {
      width: profile.avatar,
      height: profile.avatar,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    semester: { ...text.label, color: colors.textMuted },
    menu: { gap: profile.menuGap },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: profile.itemGap,
      paddingHorizontal: space.s12,
      height: profile.itemHeight,
      borderRadius: radius.field,
    },
    itemLabel: { ...text.buttonSmall, color: colors.text },
    dot: {
      width: settings.dot,
      height: settings.dot,
      marginLeft: -profile.dotPull,
      borderRadius: radius.pill,
      backgroundColor: colors.danger,
    },
  });
};
