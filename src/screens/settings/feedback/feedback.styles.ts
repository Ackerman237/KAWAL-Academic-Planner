import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, feedback, radius, border, semester, space, text } = kawal;
  const centered = { alignItems: 'center', justifyContent: 'center' } as const;
  const card = {
    borderRadius: radius.md,
    borderWidth: border.strong,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  } as const;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: semester.top,
      paddingBottom: space.s24,
      gap: space.s20,
    },

    menu: { width: kawal.size.touch, height: kawal.size.touch, alignItems: 'flex-end', justifyContent: 'center' },

    kinds: { flexDirection: 'row', gap: space.s12 },
    kind: { ...card, flex: 1, padding: feedback.cardPadding, gap: space.s12 },
    kindSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    kindTile: {
      ...centered,
      width: feedback.tile,
      height: feedback.tile,
      borderRadius: radius.tile,
      backgroundColor: colors.primarySoft,
    },
    tileSelected: { backgroundColor: colors.primary },
    kindTitle: { ...text.itemTitle, color: colors.text },
    kindSub: { ...text.label, color: colors.textMuted },

    grid: { ...card, borderWidth: border.thin, padding: space.s8 },
    gridRow: { flexDirection: 'row' },
    area: { flex: 1, alignItems: 'center', gap: feedback.areaGap, paddingVertical: space.s8 },
    areaTile: {
      ...centered,
      width: feedback.tile,
      height: feedback.tile,
      borderRadius: radius.tile,
      backgroundColor: colors.surfaceSunken,
    },
    areaLabel: { ...text.label, color: colors.textMuted, textAlign: 'center' },
    areaLabelSelected: { color: colors.text },

    paper: { ...card, borderWidth: border.thin },
    paperInvalid: { borderColor: colors.danger },
    entry: { padding: feedback.cardPadding, gap: feedback.areaGap },
    entryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    entryLabel: { ...text.buttonSmall, color: colors.text, flexShrink: 1 },
    entryNote: { ...text.label, color: colors.textMuted },
    input: { ...text.inputMultiline, padding: 0, color: colors.text, textAlignVertical: 'top' },
    mainInput: { minHeight: feedback.mainHeight },
    detailInput: { minHeight: feedback.detailHeight },
    divider: { height: border.thin, marginHorizontal: feedback.cardPadding, backgroundColor: colors.line },
    error: { ...text.label, color: colors.danger },

    scale: { flexDirection: 'row', gap: space.s8 },
    score: {
      ...centered,
      flex: 1,
      height: feedback.tile,
      borderRadius: radius.tile,
      backgroundColor: colors.surfaceSunken,
    },
    scoreText: { ...text.buttonSmall, color: colors.textMuted },
    scoreTextSelected: { color: colors.onPrimary },
    gridError: { borderColor: colors.danger },

    footer: {
      gap: space.s12,
      paddingHorizontal: space.s20,
      paddingTop: space.s12,
      paddingBottom: space.s16,
    },
    privacy: { ...text.label, color: colors.textMuted, textAlign: 'center' },
    options: { gap: space.s12 },
  });
};
