import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, space, radius, border, text, widget } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.s20, paddingTop: space.s12, paddingBottom: space.s24, gap: space.s16 },
    intro: { ...text.subtitle, color: colors.textMuted, textAlign: 'justify' },

    picker: { gap: space.s8 },
    optionRow: { flexDirection: 'row', gap: space.s8 },
    option: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    optionAll: { flexDirection: 'row', gap: space.s8, paddingHorizontal: space.s16, paddingVertical: space.s12 },
    optionTile: { flex: 1, gap: space.s4, minHeight: widget.tileMinHeight, paddingHorizontal: space.s4, paddingVertical: space.s12 },
    optionOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    optionText: { ...text.label, color: colors.text, textAlign: 'center' },
    optionTextOn: { color: colors.onPrimary },
    optionCount: { ...text.label, marginLeft: 'auto', color: colors.textMuted },

    section: { gap: space.s12, marginTop: space.s8 },
    sectionLabel: { ...text.sectionTitle, color: colors.text },

    card: {
      overflow: 'hidden',
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    cardSmall: { flexDirection: 'row' },
    // Alas contoh lebih gelap dari kartu, supaya tepi widget terang tetap terlihat.
    stage: { padding: space.s16, backgroundColor: colors.line },
    stageSmall: { width: widget.smallStage },
    // Tombol Pasang selalu di sudut kanan bawah, di kartu lebar maupun kecil.
    info: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s12, padding: space.s16 },
    infoSmall: { flex: 1, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'space-between' },
    infoText: { flex: 1 },
    nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s8 },
    name: { ...text.itemTitle, color: colors.text },
    cells: { ...text.label, color: colors.textMuted },
    sub: { ...text.bodySmall, color: colors.textMuted },
    placed: { flexDirection: 'row', alignItems: 'center', gap: space.s4, marginTop: space.s4 },
    placedText: { ...text.label, color: colors.success },
    add: { alignSelf: 'flex-end' },
  });
};
