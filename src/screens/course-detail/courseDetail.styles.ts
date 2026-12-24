import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, courseDetail: detail, tasks, text, radius, space, border, size } = kawal;
  const card = {
    backgroundColor: colors.surface,
    borderWidth: border.thin,
    borderColor: colors.line,
  } as const;

  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingTop: detail.top,
      paddingHorizontal: space.s20,
      paddingBottom: detail.bottom,
      gap: detail.gap,
    },

    bar: { height: size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    barSlot: { width: size.touch, height: size.touch, justifyContent: 'center' },
    barSlotRight: { alignItems: 'flex-end' },
    barTitle: { ...text.button, color: colors.textMuted },

    head: { gap: detail.headGap },
    info: { ...text.bodySmall, color: colors.textMuted },
    name: { ...text.screenTitle, color: colors.text },
    lecturer: { ...text.bodyMedium, color: colors.textMuted },

    next: {
      padding: space.s16,
      gap: space.s4,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
    },
    nextLabel: { ...text.badge, color: colors.textMuted, textTransform: 'uppercase' },
    nextTime: { ...text.sheetTitle, color: colors.text },
    nextRoom: { ...text.bodySmall, color: colors.textMuted },

    section: { gap: detail.sectionGap },
    sectionTitle: { ...text.sectionLabel, color: colors.textMuted, textTransform: 'uppercase' },
    sectionEmpty: { ...text.emptyBody, color: colors.textMuted },

    row: {
      ...card,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.s12,
      paddingHorizontal: space.s16,
      paddingVertical: detail.rowPaddingY,
      borderRadius: detail.rowRadius,
    },
    rowHead: { flexDirection: 'row', alignItems: 'center', gap: kawal.space.s8 },
    rowTag: {
      paddingHorizontal: kawal.space.s8,
      paddingVertical: 2,
      borderRadius: kawal.radius.pill,
      backgroundColor: kawal.colors.primarySoft,
    },
    rowTagText: { ...kawal.text.label, color: kawal.colors.primary },
    rowSide: { alignItems: 'flex-end', gap: kawal.space.s8 },
    rowOff: { opacity: 0.45 },
    rowMain: { flex: 1, gap: detail.rowTextGap },
    rowTitle: { ...text.panelItem, color: colors.text },
    rowSubtitle: { ...text.label, color: colors.textMuted },
    rowRight: { ...text.buttonSmall, color: colors.text },

    task: {
      ...card,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: space.s12,
      padding: space.s16,
      borderRadius: radius.md,
    },
    taskMain: { flex: 1, gap: space.s4, minHeight: tasks.check },
    taskTitle: { ...text.panelItem, color: colors.text },
    taskTitleDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
    taskInfo: { flexDirection: 'row', justifyContent: 'space-between', gap: space.s8 },
    taskDue: { ...text.label, flexShrink: 1, color: colors.textMuted },
    taskDueOverdue: { color: colors.danger },
    priority: text.sectionLabel,
    priorityHigh: { color: colors.danger },
    priorityMid: { color: colors.warning },
    priorityLow: { color: colors.primary },

    history: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    historyText: { ...text.buttonSmall, color: colors.textMuted },

    notFound: { padding: space.s20, gap: space.s16 },
  });
};
