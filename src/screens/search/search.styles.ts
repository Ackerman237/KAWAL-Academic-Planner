import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, search, radius, space, text, border } = kawal;
  const card = { borderWidth: border.thin, borderColor: colors.line, backgroundColor: colors.surface };
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    bar: { flexDirection: 'row', alignItems: 'center', gap: space.s12, paddingHorizontal: space.s20 },
    field: {
      flex: 1,
      height: search.inputHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingLeft: space.s16,
      paddingRight: 14,
      borderRadius: radius.pill,
      borderWidth: border.strong,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    input: { ...text.input, color: colors.text, flex: 1, padding: 0 },
    clear: {
      width: search.clear,
      height: search.clear,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceSunken,
    },
    cancel: { ...text.buttonSmall, color: colors.primary },
    content: { padding: space.s20, paddingTop: space.s24, paddingBottom: space.s24, gap: search.sectionGap },

    section: { gap: 6 },
    sectionLabel: { ...text.badge, color: colors.textMuted, textTransform: 'uppercase' },
    group: { ...card, borderRadius: search.groupRadius, overflow: 'hidden' },
    row: {
      height: search.rowHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      paddingLeft: space.s12,
      paddingRight: space.s12,
    },
    rowTile: {
      width: search.rowTile,
      height: search.rowTile,
      borderRadius: radius.tile,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    rowText: { flex: 1, gap: 2 },
    rowTitle: { ...text.buttonSmall, color: colors.text },
    rowSubtitle: { ...text.weekday, color: colors.textMuted },
    danger: { color: colors.danger },
    divider: { height: border.thin, backgroundColor: colors.line },
    dividerInset: { marginLeft: search.dividerInset, marginRight: space.s16 },

    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      flexBasis: '45%',
      flexGrow: 1,
      minHeight: search.tileHeight,
      justifyContent: 'center',
      gap: space.s4,
      padding: 14,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
    },
    tileBare: { minHeight: search.tileHeightBare },
    tileTitle: { ...text.buttonSmall, color: colors.primary },
    tileSubtitle: { ...text.weekday, color: colors.primary },
    statValue: { ...text.barTitle, color: colors.primary },

    hintBlock: { gap: space.s8 },
    hintLabel: { ...text.weekday, color: colors.textMuted },
    hints: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
    hint: {
      ...card,
      height: search.hintHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: space.s12,
      borderRadius: radius.pill,
    },
    hintText: { ...text.weekday, color: colors.text },

    notFound: {
      ...card,
      alignItems: 'center',
      gap: space.s12,
      padding: space.s24,
      borderRadius: radius.lg,
    },
    notFoundTitle: { ...text.itemTitle, color: colors.text, textAlign: 'center' },
    notFoundBody: { ...text.emptyBody, color: colors.textMuted, textAlign: 'center' },
    addButton: { minHeight: search.buttonHeight },
  });
};
