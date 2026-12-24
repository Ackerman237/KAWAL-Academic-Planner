import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { alarm, colors, hero, radius, border, scrim, size, update, text, shadows } = kawal;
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
      maxHeight: update.popupMaxHeight,
      overflow: 'hidden',
      borderRadius: radius.lg,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      ...shadows.dialog,
    },
    popupHero: {
      alignItems: 'center',
      gap: update.popupHeroGap,
      paddingVertical: update.popupHeroPadding,
      paddingHorizontal: update.dialogPadding,
      backgroundColor: hero.bg,
    },
    popupTile: {
      width: update.popupTile,
      height: update.popupTile,
      marginBottom: update.popupHeroGap,
      borderRadius: update.notesRadius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: alarm.screen.accent,
    },
    popupTitle: { ...text.barTitle, color: alarm.screen.text, textAlign: 'center' },
    popupVersion: { ...text.bodySmall, color: alarm.screen.soft, textAlign: 'center' },
    popupBody: { flexShrink: 1, padding: update.dialogPadding, gap: update.dialogGap },
    popupMessage: { ...text.tourBody, color: colors.text, textAlign: 'center' },
    notesCard: {
      flexShrink: 1,
      minHeight: update.notesMinHeight,
      padding: update.notesPadding,
      gap: update.notesGap,
      borderRadius: update.notesRadius,
      backgroundColor: colors.bg,
    },
    versionRow: { flexDirection: 'row', alignItems: 'center', gap: update.bulletGap },
    version: { ...text.itemTitle, color: colors.text },
    date: { ...text.bodySmall, color: colors.textMuted, marginLeft: 'auto' },
    notesScroll: { flexGrow: 0, flexShrink: 1 },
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
    noteTitle: { fontFamily: text.chip.fontFamily },
    noteKind: { ...text.fieldLabel, color: colors.primary },
    sheetNotes: { flexGrow: 0, maxHeight: update.sheetNotesMaxHeight },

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
