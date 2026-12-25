import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, notif, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: notif.top,
      paddingBottom: notif.bottom,
      gap: notif.gap,
    },
    card: {
      padding: notif.cardPadding,
      gap: notif.cardGap,
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    cardTitle: { ...text.itemTitle, color: colors.text },
    cardBody: { ...text.bodySmall, color: colors.textMuted },

    // Status alarm
    statusCard: { gap: notif.statusGap },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: notif.rowGap },
    tile: {
      width: notif.tile,
      height: notif.tile,
      borderRadius: notif.tileRadius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    tileReady: { backgroundColor: colors.successSoft },
    tileMissing: { backgroundColor: colors.warningSoft },
    statusTexts: { flex: 1, gap: notif.textGap },
    statusLabel: { ...text.buttonSmall, color: colors.text },
    statusValue: { ...text.meta, color: colors.textMuted },
    fixButton: {
      paddingVertical: notif.fixPaddingY,
      paddingHorizontal: space.s16,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    fixLabel: { ...text.chip, color: colors.onPrimary },

    // Sakelar layar penuh
    switchCard: { flexDirection: 'row', alignItems: 'center', gap: notif.statusGap },
    switchTexts: { flex: 1, gap: notif.switchTextGap },

    countPill: {
      paddingVertical: notif.pillPaddingY,
      paddingHorizontal: notif.pillPaddingX,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
    },
    countText: { ...text.chip, color: colors.text },

    // Panduan baterai
    batteryCard: {
      paddingTop: notif.batteryPadding.top,
      paddingHorizontal: notif.batteryPadding.side,
      paddingBottom: notif.batteryPadding.bottom,
      gap: notif.batteryGap,
      borderRadius: notif.batteryRadius,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    batteryTitle: { ...text.formBarTitle, color: colors.text },
    batteryBody: { ...text.emptyBody, color: colors.textMuted },
    guideToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: notif.togglePaddingY,
      paddingHorizontal: space.s16,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
    },
    guideLabel: { ...text.chip, color: colors.primary },
    brandRow: { flexDirection: 'row', flexWrap: 'wrap', gap: notif.brandGap },
    brand: {
      height: notif.brandHeight,
      justifyContent: 'center',
      paddingHorizontal: notif.brandPaddingX,
      borderRadius: radius.pill,
      borderWidth: notif.brandBorder,
      borderColor: colors.line,
    },
    brandSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
    brandLabel: { ...text.meta, color: colors.textMuted },
    brandLabelSelected: { color: colors.onPrimary },
    tip: {
      paddingVertical: notif.tipPadding.y,
      paddingHorizontal: notif.tipPadding.x,
      borderRadius: notif.tipRadius,
      backgroundColor: colors.surfaceSunken,
    },
    tipText: { ...text.emptyBody, color: colors.text },
    batteryButton: {
      alignItems: 'center',
      paddingVertical: notif.batteryButtonPaddingY,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    batteryButtonLabel: { ...text.buttonSmall, color: colors.onPrimary },
    batteryLink: { alignItems: 'center', paddingVertical: notif.batteryLinkPaddingY },
    batteryLinkLabel: { ...text.chip, color: colors.textMuted },

    // Dialog izin
    later: { alignItems: 'center', paddingVertical: space.s8 },
    laterText: { ...text.buttonSmall, color: colors.textMuted },
  });
};
