import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, alarm, text } = kawal;
  const { screen } = alarm;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.s20, paddingTop: alarm.top, paddingBottom: alarm.bottom },

    // Kartu pratinjau layar alarm
    preview: {
      marginTop: alarm.previewTop,
      paddingVertical: alarm.previewPadding.y,
      paddingHorizontal: alarm.previewPadding.x,
      gap: alarm.previewTextGap,
      borderRadius: alarm.previewRadius,
      backgroundColor: screen.bg,
    },
    previewTime: { ...text.previewTime, color: screen.text },
    previewTitle: { ...text.itemTitle, color: screen.text },
    previewHint: { ...text.label, maxWidth: alarm.previewHintWidth, color: screen.soft },
    badge: {
      position: 'absolute',
      top: alarm.badge.top,
      right: alarm.previewPadding.x,
      width: alarm.badge.width,
      height: alarm.badge.height,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: screen.accent,
    },
    badgeText: { ...text.previewBadge, color: screen.bg },
    previewPlay: {
      position: 'absolute',
      right: alarm.previewPadding.x,
      bottom: alarm.previewPadding.y,
      width: alarm.play,
      height: alarm.play,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: screen.accent,
    },

    section: { ...text.meta, color: colors.textMuted, textTransform: 'uppercase', marginBottom: alarm.labelGap },
    sectionFirst: { marginTop: alarm.sectionTop },
    sectionNext: { marginTop: alarm.sectionTop },
    box: {
      borderRadius: alarm.cardRadius,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    switchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: alarm.switchPaddingY,
      paddingHorizontal: alarm.switchPaddingX,
      gap: alarm.optionGap,
    },
    switchTexts: { flex: 1, gap: alarm.switchTextGap },
    switchTitle: { ...text.chip, color: colors.text },
    switchSub: { ...text.timeLabel, color: colors.textMuted },

    // Enam suara KAWAL
    list: { marginTop: alarm.cardGap, paddingHorizontal: alarm.listPadding },
    divider: { height: alarm.divider, backgroundColor: colors.line },
    option: { flexDirection: 'row', alignItems: 'center', gap: alarm.optionGap, paddingVertical: alarm.optionPaddingY },
    optionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: alarm.optionGap },
    radio: {
      width: alarm.radio,
      height: alarm.radio,
      borderRadius: radius.pill,
      borderWidth: alarm.radioBorder,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
    optionTexts: { flex: 1, gap: space.s4 },
    optionTitle: { ...text.button, color: colors.text },
    optionSub: { ...text.sessionHint, color: colors.textMuted },
    rowPlay: {
      width: alarm.rowPlay,
      height: alarm.rowPlay,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    rowPlayIcon: { position: 'absolute' },

    // Dari HP-mu
    deviceRow: { flexDirection: 'row', alignItems: 'center' },
    devicePlay: { paddingRight: alarm.devicePaddingX },
    device: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: alarm.deviceGap,
      paddingVertical: alarm.devicePaddingY,
      paddingHorizontal: alarm.devicePaddingX,
    },
    // Volume HP
    volumeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: alarm.deviceGap,
      paddingVertical: alarm.devicePaddingY,
      paddingHorizontal: alarm.devicePaddingX,
    },
    volumeBody: { flex: 1 },
    volumeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    volumeNote: { ...text.timeLabel, color: colors.textMuted, marginTop: alarm.volumeNoteTop },
    deviceDivider: { marginHorizontal: alarm.listPadding },
    deviceTile: {
      width: alarm.deviceTile,
      height: alarm.deviceTile,
      borderRadius: radius.tile,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
  });
};
