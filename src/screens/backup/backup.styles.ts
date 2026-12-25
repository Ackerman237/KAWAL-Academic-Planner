import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, size, backup, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: backup.top,
      paddingBottom: backup.bottom,
      gap: backup.gap,
    },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: backup.headerGap },
    back: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
    headerTexts: { flex: 1, paddingTop: backup.headerLift },
    title: { ...text.sectionTitle, color: colors.text },
    subtitle: { ...text.bodySmall, color: colors.textMuted },
    note: { ...text.label, color: colors.textMuted },

    // Kartu
    card: {
      padding: backup.cardPadding,
      gap: backup.cardGap,
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: space.s12 },
    tile: {
      width: backup.tile,
      height: backup.tile,
      borderRadius: radius.field,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    cardTexts: { flex: 1 },
    cardTitle: { ...text.itemTitle, color: colors.text },
    cardSubtitle: { ...text.label, color: colors.textMuted },
    button: { paddingVertical: backup.buttonPadding },
    smallButton: { paddingVertical: backup.smallButtonPadding },
    buttonText: { ...text.buttonSmall },
    buttons: { gap: backup.buttonGap },
    dimPrimary: { opacity: backup.dimPrimary },
    dimSecondary: { opacity: backup.dimSecondary },

    // Pilihan tempat simpan
    targets: { marginTop: backup.headSpace, flexDirection: 'row', gap: space.s8 },

    // Kartu Google Drive
    driveBody: { marginTop: backup.headSpace, gap: backup.cardGap },
    driveBodyOff: { marginTop: backup.headSpace, gap: backup.disconnectedGap },
    account: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: backup.boxIconGap,
      paddingVertical: backup.chipPaddingY,
      paddingHorizontal: backup.chipPaddingX,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
    },
    accountPhoto: { width: backup.accountPhoto, height: backup.accountPhoto, borderRadius: radius.pill },
    accountTexts: { flex: 1 },
    accountText: { ...text.chip, color: colors.primary },
    autoRow: { flexDirection: 'row', alignItems: 'center', gap: backup.boxIconGap, paddingHorizontal: backup.boxPadding },
    autoLabel: { ...text.meta, color: colors.text, flex: 1 },
    lastBox: {
      flexDirection: 'row',
      gap: backup.boxIconGap,
      padding: backup.boxPadding,
      borderRadius: backup.boxRadius,
      backgroundColor: colors.surfaceSunken,
    },
    lastTexts: { flex: 1, gap: backup.noteGap },
    lastTitle: { ...text.meta, color: colors.text },
    lastNote: { ...text.sessionHint, color: colors.textMuted },
    barTrack: {
      height: backup.barHeight,
      marginTop: backup.boxIconGap,
      borderRadius: radius.pill,
      backgroundColor: colors.line,
      overflow: 'hidden',
    },
    barFill: { height: backup.barHeight, borderRadius: radius.pill, backgroundColor: colors.primary },
    emptyNote: { ...text.label, color: colors.textMuted },

    // Kartu Cadangan ke berkas
    fileBody: { marginTop: backup.fileHeadSpace, gap: backup.buttonGap },
    contents: { gap: kawal.space.s16 },
    fileHint: { ...text.sessionHint, color: colors.textMuted },

    // Kartu Ruang yang dipakai
    storageBody: { marginTop: backup.headSpace, gap: backup.countsGap },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s12 },
    rowFirst: { paddingBottom: backup.rowBottom },
    rowDivided: {
      paddingTop: backup.rowTop,
      paddingBottom: backup.rowBottom,
      borderTopWidth: border.thin,
      borderTopColor: colors.line,
    },
    rowLast: { paddingTop: backup.rowTop, borderTopWidth: border.thin, borderTopColor: colors.line },
    rowTexts: { flex: 1, gap: backup.rowGap },
    rowLabel: { ...text.buttonSmall, color: colors.text },
    rowHint: { ...text.sessionHint, color: colors.textMuted },
    counts: { ...text.timeLabel, lineHeight: text.sessionHint.lineHeight, color: colors.textMuted },

    // Lembar kata sandi (cadangan lama)
    sheetHint: { ...text.bodySmall, color: colors.textMuted },
  });
};
