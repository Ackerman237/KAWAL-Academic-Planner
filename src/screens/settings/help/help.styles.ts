import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { help, colors, text, radius, border, space, alarm, hero, size } = kawal;
  const tile = { alignItems: 'center', justifyContent: 'center' } as const;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.s20, paddingTop: space.s4, paddingBottom: space.s24 },
    back: { ...tile, width: size.touch, height: size.touch, marginLeft: -help.backPull },
    title: { ...text.helpTitle, color: colors.text, marginTop: space.s12 },

    searchArea: { marginTop: help.searchTop },
    kayo: { right: 0 },
    search: {
      height: help.search,
      flexDirection: 'row',
      alignItems: 'center',
      gap: help.searchGap,
      paddingHorizontal: space.s16,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    input: { ...text.inputMultiline, flex: 1, padding: 0, color: colors.text },

    tour: {
      flexDirection: 'row',
      gap: help.tourGap,
      marginTop: space.s16,
      padding: help.tourPadding,
      paddingBottom: space.s8,
      borderRadius: radius.lg,
      backgroundColor: hero.bg,
    },
    tourTile: { ...tile, width: help.tourTile, height: help.tourTile, borderRadius: radius.field, backgroundColor: hero.accent },
    tourTexts: { flex: 1, alignItems: 'flex-start' },
    tourTitle: { ...text.tipTitle, color: alarm.screen.text },
    tourBody: { ...text.sessionBody, color: alarm.screen.soft },
    tourButton: {
      ...tile,
      minHeight: help.tourButton,
      marginTop: help.tourButtonTop,
      paddingHorizontal: help.tourButtonPadding,
      borderRadius: radius.pill,
      backgroundColor: hero.accent,
    },
    tourButtonText: { ...text.panelHint, color: hero.bg },

    section: { marginTop: help.sectionTop, gap: help.labelGap },
    label: { ...text.sectionLabel, color: colors.textMuted, textTransform: 'uppercase' },
    group: {
      paddingHorizontal: help.rowPadding,
      borderRadius: help.groupRadius,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    row: { minHeight: help.row, flexDirection: 'row', alignItems: 'center', gap: space.s12 },
    tile: { ...tile, width: help.tile, height: help.tile, borderRadius: radius.sm, backgroundColor: colors.primarySoft },
    rowTitle: { ...text.buttonSmall, flex: 1, color: colors.text },
    rowRead: { color: colors.textMuted },
    badge: { ...tile, minHeight: help.badge, paddingHorizontal: help.badgePadding, borderRadius: radius.pill, backgroundColor: hero.accent },
    badgeText: { ...text.panelHint, color: hero.bg },
    divider: { height: border.thin, marginLeft: help.dividerInset, backgroundColor: colors.line },

    notFound: { alignItems: 'center', gap: space.s16, marginTop: space.s24 },
    empty: { ...text.emptyBody, color: colors.textMuted, textAlign: 'center' },
    reset: { alignSelf: 'center', marginTop: space.s16, paddingVertical: space.s12, paddingHorizontal: space.s16 },
    resetText: { ...text.buttonSmall, color: colors.textMuted },

    tip: { flexDirection: 'row', gap: space.s12 },
    tipTexts: { flex: 1, gap: help.tipGap },
    tipTitle: { ...text.panelItem, color: colors.text },
    tipBody: { ...text.tourBody, color: colors.textMuted },
  });
};
