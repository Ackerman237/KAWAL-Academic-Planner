import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { mission, colors, text, radius, border, space, shadows } = kawal;
  return StyleSheet.create({
    card: {
      padding: mission.padding,
      gap: mission.rowGap,
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      ...shadows.mission,
    },
    kayo: { right: mission.kayo.side },
    head: {
      flexDirection: 'row',
      gap: space.s16,
      paddingTop: mission.headTop,
      paddingHorizontal: mission.headSide,
      paddingBottom: mission.headBottom,
    },
    ring: { width: mission.ring, height: mission.ring },
    ringLabel: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    ringText: { ...text.fieldLabel, color: colors.text },
    headTexts: { flex: 1 },
    title: { ...text.sheetTitle, color: colors.text },
    subtitle: { ...text.label, color: colors.textMuted },
    close: {
      width: mission.close,
      height: mission.close,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSunken,
    },
    row: {
      minHeight: mission.row,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      paddingHorizontal: space.s12,
      paddingVertical: space.s8,
      borderRadius: mission.rowRadius,
      borderWidth: mission.rowBorder,
      borderColor: 'transparent',
    },
    rowActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    mark: {
      width: mission.mark,
      height: mission.mark,
      borderRadius: radius.pill,
      borderWidth: mission.markBorder,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    markDone: { borderWidth: 0, backgroundColor: colors.primary },
    rowTexts: { flex: 1, gap: mission.textGap },
    rowTitle: { ...text.buttonSmall, color: colors.text },
    rowTitleDone: { color: colors.textMuted },
    rowSubtitle: { ...text.timeLabel, color: colors.textMuted },
    start: {
      height: mission.start,
      justifyContent: 'center',
      paddingHorizontal: space.s16,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    startText: { ...text.meta, color: colors.onPrimary },
  });
};
