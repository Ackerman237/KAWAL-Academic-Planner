import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, courseDetail: detail, courses, meeting, text, radius, space, border } = kawal;
  const card = { backgroundColor: colors.surface, borderWidth: border.thin, borderColor: colors.line } as const;
  const center = { alignItems: 'center', justifyContent: 'center' } as const;
  const row = { ...card, borderRadius: radius.field, padding: meeting.rowPadding } as const;

  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    list: {
      paddingTop: detail.top,
      paddingHorizontal: space.s20,
      paddingBottom: detail.bottom,
      gap: meeting.rowGap,
    },
    detail: {
      paddingTop: detail.top,
      paddingHorizontal: space.s20,
      paddingBottom: detail.bottom,
      gap: detail.gap,
    },
    form: { flex: 1, paddingTop: detail.top, paddingHorizontal: space.s20, paddingBottom: space.s24, gap: meeting.formGap },
    formBody: { flex: 1 },
    formContent: { gap: meeting.formGap },

    head: { gap: detail.headGap },
    noteHead: { marginBottom: meeting.formGap },
    listHead: { paddingTop: meeting.rowGap, paddingBottom: meeting.rowGap },
    eyebrow: { ...text.eyebrow, color: colors.textMuted },
    title: { ...text.screenTitle, color: colors.text },
    titleEmpty: { color: colors.textMuted },
    subtitle: { ...text.subtitle, color: colors.textMuted },

    row: { ...row, flexDirection: 'row', alignItems: 'center', gap: space.s12 },
    rowNext: { backgroundColor: colors.primarySoft },
    rowTexts: { flex: 1, gap: detail.rowTextGap },
    rowTitle: { ...text.noticeTitle, color: colors.text },
    rowTitleEmpty: { color: colors.textMuted },
    rowSub: { ...text.label, color: colors.textMuted },
    number: { width: meeting.number, height: meeting.number, borderRadius: radius.tile, backgroundColor: colors.primarySoft, ...center },
    numberNext: { backgroundColor: colors.surface },
    numberText: { ...text.noticeTitle, color: colors.primary },

    chips: { flexDirection: 'row', gap: space.s8 },
    chip: { paddingHorizontal: meeting.chipPaddingX, gap: meeting.chipGap },
    chipLabel: { color: colors.text },

    section: { gap: detail.sectionGap },
    sectionTitle: { ...text.sectionLabel, color: colors.textMuted, textTransform: 'uppercase' },
    note: { ...card, borderRadius: radius.md, padding: space.s16 },
    noteText: { ...text.bodyMedium, lineHeight: meeting.noteLine, color: colors.text },

    copyRow: { ...row, gap: meeting.rowGap },
    failedRow: { borderColor: colors.danger },
    failedHead: { flexDirection: 'row', alignItems: 'center', gap: space.s12 },
    failedText: { ...text.label, color: colors.danger },
    failedActions: { flexDirection: 'row', gap: space.s16, paddingLeft: meeting.actionInset },
    retry: { ...text.chip, color: colors.primary },
    remove: { ...text.chip, color: colors.textMuted },
    track: { height: meeting.track, borderRadius: radius.pill, backgroundColor: colors.primarySoft, overflow: 'hidden' },
    trackFill: { height: meeting.track, borderRadius: radius.pill, backgroundColor: colors.primary },

    empty: {
      ...card,
      alignItems: 'center',
      gap: space.s12,
      paddingVertical: meeting.emptyPaddingY,
      paddingHorizontal: space.s24,
      borderRadius: radius.lg,
    },
    emptyTile: { width: courses.emptyTile, height: courses.emptyTile, borderRadius: radius.pill, backgroundColor: colors.primarySoft, ...center },
    emptyTitle: { ...text.sheetTitle, color: colors.text, textAlign: 'center' },
    emptyBody: { ...text.emptyBody, color: colors.textMuted, textAlign: 'center' },
    infoRow: { flexDirection: 'row', gap: space.s8, paddingTop: space.s4 },
    info: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: meeting.chipGap,
      paddingHorizontal: space.s12,
      paddingVertical: space.s8,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.bg,
    },
    infoText: { ...text.label, color: colors.text },

    sheetTitle: text.sectionTitle,
    sheetOptions: { gap: meeting.rowGap },
    sheetNote: { ...text.label, color: colors.textMuted, lineHeight: meeting.sheetNoteLine },

    source: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      padding: meeting.rowPadding,
      borderRadius: radius.field,
      backgroundColor: colors.primarySoft,
    },
    sourceTile: { width: meeting.sourceTile, height: meeting.sourceTile, borderRadius: radius.tile, backgroundColor: colors.surface, ...center },
    sourceHint: { ...text.label, color: colors.text },

    noteInput: {
      ...card,
      ...text.bodyMedium,
      flex: 1,
      lineHeight: meeting.noteLine,
      padding: space.s16,
      borderRadius: radius.field,
      color: colors.text,
      textAlignVertical: 'top',
    },
    dateFixed: { ...card, borderRadius: radius.field, paddingHorizontal: space.s16, paddingVertical: meeting.rowPadding },
    dateText: { ...text.input, color: colors.textMuted },
  });
};
