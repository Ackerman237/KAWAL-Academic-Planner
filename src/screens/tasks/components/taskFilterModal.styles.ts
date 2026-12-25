import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { border, colors, filter, radius, space, text } = kawal;
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...text.sectionTitle, color: colors.text },
    close: {
      width: filter.closeButton,
      height: filter.closeButton,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceSunken,
      alignItems: 'center',
      justifyContent: 'center',
    },
    group: { gap: space.s8 },
    groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    groupLabel: { ...text.badge, color: colors.textMuted },
    groupValue: { ...text.meta, color: colors.textMuted },
    groupValueOn: { color: colors.primary },
    row: { flexDirection: 'row', gap: space.s8 },

    // Jenis: kotak berikon. Prioritas: titik warna di samping namanya.
    option: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    optionOn: { borderColor: colors.primary, backgroundColor: colors.primary },
    tile: { height: filter.tileHeight, gap: space.s4, borderRadius: radius.md },
    level: { height: filter.levelHeight, flexDirection: 'row', gap: space.s8, borderRadius: radius.pill },
    dot: { width: filter.dot, height: filter.dot, borderRadius: radius.pill },
    optionText: { ...text.chip, color: colors.text },
    optionTextOn: { color: colors.onPrimary },

    // Mata kuliah dan catatan dalam satu kartu.
    card: { borderRadius: radius.md, borderWidth: border.thin, borderColor: colors.line, overflow: 'hidden' },
    cardRow: {
      minHeight: filter.rowHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      paddingHorizontal: space.s16,
      paddingVertical: space.s8,
    },
    cardLine: { borderTopWidth: border.thin, borderTopColor: colors.line },
    cardText: { ...text.bodyMedium, color: colors.text, flex: 1 },
    courses: { backgroundColor: colors.surfaceSunken },
    courseText: { ...text.bodySmall, color: colors.text, flex: 1 },
    courseTextOn: { ...text.buttonSmall, color: colors.primary },

    reset: { width: filter.resetWidth, minHeight: filter.buttonHeight },
    apply: { flex: 1, minHeight: filter.buttonHeight },
  });
};
