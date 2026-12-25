import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { archive, colors, radius, space, text, border } = kawal;
  const card = { borderWidth: border.thin, borderColor: colors.line, backgroundColor: colors.surface };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.s20, paddingTop: space.s12, paddingBottom: space.s24 },
    intro: { ...text.subtitle, color: colors.textMuted, marginTop: space.s20, marginBottom: space.s12 },

    options: { gap: space.s12 },
    option: {
      ...card,
      minHeight: archive.optionHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s16,
      paddingHorizontal: archive.optionPadding,
      paddingVertical: space.s12,
      borderRadius: radius.card,
    },
    optionSelected: {
      borderWidth: border.strong,
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    radio: {
      width: archive.radio,
      height: archive.radio,
      borderRadius: radius.pill,
      borderWidth: border.strong,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
    optionText: { flex: 1, gap: 2 },
    optionTitle: { ...text.itemTitle, color: colors.text },
    optionSubtitle: { ...text.label, color: colors.textMuted },

    note: {
      flexDirection: 'row',
      gap: 10,
      marginTop: archive.noteTop,
      padding: space.s16,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceSunken,
    },
    noteText: { ...text.label, lineHeight: archive.noteLine, color: colors.textMuted, flex: 1 },

    how: { ...card, marginTop: archive.howTop, padding: archive.howPadding, borderRadius: radius.card },
    howTitle: { ...text.panelItem, color: colors.text },
    steps: { flexDirection: 'row', gap: archive.stepGap, marginTop: archive.stepTop },
    stepLine: {
      position: 'absolute',
      left: archive.stepInset + archive.stepDot / 2,
      // Sampai titik tengah lingkaran kolom berikutnya.
      right: -(archive.stepGap + archive.stepInset + archive.stepDot / 2),
      top: archive.stepDot / 2 - 1,
      height: 2,
      backgroundColor: colors.line,
    },
    step: { flex: 1 },
    stepDot: {
      width: archive.stepDot,
      height: archive.stepDot,
      marginLeft: archive.stepInset,
      marginBottom: space.s12,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    stepDotEnd: { backgroundColor: colors.primary },
    stepTitle: { ...text.chip, color: colors.text },
    stepBody: { ...text.timeLabel, lineHeight: archive.captionLine, color: colors.textMuted, marginTop: 3 },
    footnote: { ...text.timeLabel, color: colors.textMuted, marginTop: space.s12 },
  });
};
