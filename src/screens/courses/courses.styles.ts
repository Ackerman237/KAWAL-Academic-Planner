import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, courses, text, radius, space, border, size } = kawal;
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingBottom: courses.bottom,
      gap: courses.gap,
    },

    // Rata atas: ikon sejajar dengan milik tab lain (useHeaderTop).
    header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    headerText: { flex: 1, gap: space.s4 },
    title: { ...text.screenTitle, color: colors.text },
    subtitle: { ...text.bodySmall, color: colors.textMuted },
    headerSlot: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },

    periodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s8 },
    period: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s8,
      paddingLeft: space.s16,
      paddingRight: courses.pillPaddingX,
      paddingVertical: courses.pillPaddingY,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    periodText: { ...text.chip, flexShrink: 1, color: colors.text },
    add: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: courses.metaGap,
      paddingLeft: courses.pillPaddingX,
      paddingRight: space.s16,
      paddingVertical: courses.pillPaddingY,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    addText: { ...text.chip, color: colors.onPrimary },

    conflict: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      padding: space.s16,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    conflictText: { flex: 1, gap: space.s4 },
    conflictTitle: { ...text.conflictHead, color: colors.danger },
    conflictBody: { ...text.label, color: colors.text },

    list: { gap: courses.listGap },
    card: {
      padding: space.s16,
      gap: courses.cardGap,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s8 },
    cardInfo: { ...text.label, flexShrink: 1, color: colors.textMuted },
    cardTasks: { ...text.sectionLabel, color: colors.primary },
    cardName: { ...text.agendaTitle, color: colors.text },
    details: { gap: courses.metaGap },
    meta: { flexDirection: 'row', alignItems: 'center', gap: space.s8 },
    metaText: { ...text.bodySmall, flexShrink: 1, color: colors.textMuted },

    empty: {
      minHeight: courses.emptyHeight,
      alignItems: 'center',
      paddingTop: radius.lg,
      paddingBottom: space.s24,
      paddingHorizontal: space.s20,
      gap: space.s4,
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    emptyTile: {
      width: courses.emptyTile,
      height: courses.emptyTile,
      marginBottom: space.s12,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    emptyTitle: { ...text.sheetTitle, color: colors.text, textAlign: 'center' },
    emptyBody: { ...text.emptyBody, color: colors.textMuted, textAlign: 'center' },
    emptyAction: { marginTop: 'auto' },
    emptyButton: { paddingHorizontal: space.s24 },
  });
};
