import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, scrim, size, update, text, shadows } = kawal;
  return StyleSheet.create({
    // Popup
    overlay: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: update.dialogMargin,
      backgroundColor: scrim,
    },
    dialog: {
      width: '100%',
      maxWidth: size.dialogMaxWidth,
      padding: update.dialogPadding,
      gap: update.dialogGap,
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      ...shadows.dialog,
    },
    dialogHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    dialogTitle: { ...text.sectionTitle, color: colors.text, flexShrink: 1 },
    notesCard: {
      padding: update.notesPadding,
      gap: update.notesGap,
      borderRadius: update.notesRadius,
      backgroundColor: colors.bg,
    },
    versionRow: { flexDirection: 'row', alignItems: 'center', gap: update.bulletGap },
    version: { ...text.sheetTitle, color: colors.text },
    chip: {
      paddingVertical: update.chipPaddingY,
      paddingHorizontal: update.chipPaddingX,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
    },
    chipText: { ...text.meta, color: colors.text },
    date: { ...text.bodySmall, color: colors.textMuted, marginLeft: 'auto' },
    notesScroll: { maxHeight: update.notesMaxHeight },
    notesList: { gap: update.notesGap },
    dialogNote: { ...text.bodySmall, color: colors.text },
    ignoreText: { ...text.bodySmall, color: colors.textMuted },
    link: { ...text.chip, color: colors.textMuted, textAlign: 'center' },

    // Butir catatan rilis
    noteRow: { flexDirection: 'row', gap: update.bulletGap },
    bullet: {
      width: update.bullet,
      height: update.bullet,
      marginTop: update.bulletTop,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    noteText: { flex: 1 },

    // Lembar
    sheetHead: { flexDirection: 'row', alignItems: 'center', gap: update.headGap },
    tile: {
      width: update.tile,
      height: update.tile,
      borderRadius: radius.field,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    tileDanger: { backgroundColor: colors.dangerSoft },
    headTexts: { flex: 1, gap: update.textGap },
    sheetTitle: { ...text.sheetTitle, color: colors.text },
    sheetSub: { ...text.bodySmall, color: colors.textMuted },
    section: { ...text.fieldLabel, color: colors.textMuted },
    sheetNote: { ...text.bodyMedium, color: colors.text },
    hint: { ...text.bodySmall, color: colors.textMuted },
    track: { height: update.barHeight, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
    fill: { height: update.barHeight, borderRadius: radius.pill, backgroundColor: colors.primary },
    actions: { flexDirection: 'row', gap: update.actionGap },
    action: { flex: 1 },
  });
};
