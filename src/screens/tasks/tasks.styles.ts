import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, tasks, text, radius, space, border, size } = kawal;
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    top: { paddingHorizontal: space.s20, gap: tasks.gap },

    header: {
      minHeight: tasks.headerHeight,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    // Rata atas: ikon sejajar dengan milik tab lain (useHeaderTop). Bilah mode pilih tetap di tengah.
    headerTop: { alignItems: 'flex-start' },
    headerText: { flex: 1, gap: space.s4 },
    title: { ...text.screenTitle, color: colors.text },
    subtitle: { ...text.eyebrow, color: colors.textMuted },
    headerActions: { flexDirection: 'row', gap: space.s8 },
    headerSlot: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
    filterDot: {
      position: 'absolute',
      top: tasks.filterDot.top,
      left: tasks.filterDot.left,
      width: tasks.filterDot.size,
      height: tasks.filterDot.size,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },

    barSide: { flex: 1, minHeight: size.touch, justifyContent: 'center' },
    barSideRight: { alignItems: 'flex-end' },
    barCancel: { ...text.buttonSmall, color: colors.textMuted },
    barTitle: { ...text.formBarTitle, color: colors.text },
    barSelectAll: { ...text.buttonSmall, color: colors.primary },

    chips: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s8 },

    list: {
      paddingTop: tasks.gap,
      paddingHorizontal: space.s20,
      paddingBottom: tasks.bottom,
      gap: tasks.listGap,
    },
    sectionLabel: { ...text.sectionLabel, color: colors.textMuted, textTransform: 'uppercase' },
    sectionLabelDanger: { color: colors.danger },

    card: {
      borderRadius: radius.md,
      padding: tasks.cardPadding,
      gap: tasks.cardGap,
      backgroundColor: colors.surface,
      borderWidth: border.thin,
      borderColor: colors.line,
    },
    cardDone: { borderColor: colors.surface },
    cardSelected: {
      borderRadius: radius.card,
      borderWidth: tasks.selectBorder,
      borderColor: colors.primary,
      // Bingkai lebih tebal: kurangi isi supaya ukuran kartu tetap.
      padding: tasks.cardPadding - (tasks.selectBorder - border.thin),
    },
    selectMark: {
      position: 'absolute',
      top: tasks.selectMark.inset,
      right: tasks.selectMark.offsetRight,
      width: tasks.selectMark.size,
      height: tasks.selectMark.size,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: tasks.cardGap,
    },
    cardTopLeft: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: tasks.cardGap },
    courseName: { ...text.meta, flexShrink: 1, color: colors.textMuted },
    priority: text.sectionLabel,
    priorityHigh: { color: colors.danger },
    priorityMid: { color: colors.warning },
    priorityLow: { color: colors.primary },

    cardBody: { gap: tasks.cardGap },
    cardTitle: { ...text.itemTitle, color: colors.text },
    cardTitleDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
    dueRow: { flexDirection: 'row', alignItems: 'center', gap: tasks.dueGap },
    due: { ...text.label, flexShrink: 1, color: colors.textMuted },
    dueOverdue: { ...text.meta, color: colors.danger },
    dueSoon: { ...text.meta, color: colors.warning },
    doneOn: { ...text.label, color: colors.textMuted },

    rescheduleButton: {
      alignItems: 'center',
      paddingVertical: tasks.buttonPadding,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    rescheduleText: { ...text.chip, color: colors.text },

    empty: {
      alignItems: 'center',
      gap: space.s12,
      paddingVertical: tasks.emptyPadding,
      paddingHorizontal: space.s20,
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    emptyTitle: { ...text.sheetTitle, color: colors.text, textAlign: 'center' },
    emptyBody: { ...text.emptyBody, color: colors.textMuted, textAlign: 'center' },

    activeFilters: { flexDirection: 'row', alignItems: 'center', gap: space.s8 },
    activeChips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
    activeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s8,
      height: kawal.filter.chipHeight,
      paddingLeft: 14,
      paddingRight: space.s12,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
    },
    activeChipText: { ...text.meta, color: colors.primary },
    resultCount: { ...text.label, color: colors.textMuted },
    hiddenHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    showAll: { ...text.meta, color: colors.primary },
    hidden: { opacity: kawal.nav.lockedOpacity, gap: tasks.listGap },

    archiveBar: {
      position: 'absolute',
      left: space.s20,
      right: space.s20,
      height: tasks.archiveBar.height,
      flexDirection: 'row',
      alignItems: 'center',
      gap: tasks.archiveBar.padding,
      paddingHorizontal: tasks.archiveBar.padding,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      ...kawal.shadows.actionBar,
    },
    archiveBarDisabled: { opacity: kawal.nav.lockedOpacity },
    archiveTile: {
      width: tasks.archiveBar.tile,
      height: tasks.archiveBar.tile,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.onPrimaryTile,
    },
    archiveText: { ...text.barAction, color: colors.onPrimary },
  });
};
