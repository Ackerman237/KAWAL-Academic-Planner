import { StyleSheet } from 'react-native';
import { KAWAL_FRAME, type AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { border, colors, radius, space, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.s20, paddingBottom: space.s24, gap: space.s16 },
    hero: { alignItems: 'center' },
    placed: { position: 'absolute' },
    avatar: {
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    section: { ...text.sectionTitle, color: colors.text },
    ringNote: { ...text.label, color: colors.textMuted },
    rings: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.s8 },
    /** Enam pilihan per baris. */
    ringCell: { width: `${100 / 6}%`, alignItems: 'center' },
    swatchOuter: {
      padding: space.s4,
      borderRadius: radius.pill,
      borderWidth: border.strong,
      borderColor: 'transparent',
    },
    swatchSelected: { borderColor: colors.primary },
    swatchNone: {
      width: KAWAL_FRAME.swatch,
      height: KAWAL_FRAME.swatch,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatchNoneText: { ...text.itemTitle, color: colors.textMuted },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.s12 },
    card: {
      width: '48%',
      alignItems: 'center',
      gap: space.s4,
      paddingHorizontal: space.s8,
      paddingTop: space.s12,
      paddingBottom: space.s12,
      borderRadius: radius.card,
      borderWidth: border.strong,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    /** Kartu terakhir yang sendirian ditaruh di tengah. */
    cardAlone: { marginHorizontal: '26%' },
    cardSelected: { borderColor: colors.primary },
    locked: { opacity: KAWAL_FRAME.lockedOpacity },
    name: { ...text.buttonSmall, color: colors.text, textAlign: 'center' },
    /** Dua baris syarat dan satu baris kemajuan, supaya semua kartu sama tinggi. */
    status: { minHeight: KAWAL_FRAME.statusHeight, alignItems: 'center', gap: space.s4 },
    hint: { ...text.label, color: colors.textMuted, textAlign: 'center' },
    progress: { ...text.label, color: colors.primary },
  });
};
