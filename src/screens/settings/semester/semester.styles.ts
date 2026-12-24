import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, semester, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: semester.top,
      paddingBottom: semester.bottom,
      gap: semester.gap,
    },
    empty: { ...text.bodySmall, color: colors.textMuted, textAlign: 'center' },
    card: {
      padding: semester.cardPadding,
      gap: semester.cardGap,
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    cardActive: { borderWidth: border.strong, borderColor: colors.primary, backgroundColor: colors.primarySoft },
    head: { flexDirection: 'row', alignItems: 'center' },
    headTexts: { flex: 1, gap: semester.headGap },
    otherTexts: { gap: semester.headGap },
    name: { ...text.sheetTitle, color: colors.text },
    subtitle: { ...text.bodySmall, color: colors.textMuted },
    pill: {
      paddingVertical: semester.pillPaddingY,
      paddingHorizontal: semester.pillPaddingX,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    pillText: { ...text.meta, color: colors.onPrimary },
    row: { flexDirection: 'row', gap: semester.dateGap },
    dateBox: {
      flex: 1,
      padding: semester.datePadding,
      gap: semester.headGap,
      borderRadius: radius.tile,
      backgroundColor: colors.surface,
    },
    dateLabel: { ...text.timeLabel, color: colors.textMuted },
    dateValue: { ...text.buttonSmall, color: colors.text },
    action: { flex: 1, paddingVertical: semester.actionPadding },
    // Di kartu aktif tombolnya tanpa bingkai.
    actionPlain: { paddingVertical: semester.actionPadding, borderWidth: 0 },
    add: { paddingVertical: semester.addPadding },
    addText: { color: colors.text },
    hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s8 },
    hintText: { ...text.bodySmall, color: colors.textMuted, flexShrink: 1 },
  });
};
