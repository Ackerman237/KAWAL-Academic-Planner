import { StyleSheet } from 'react-native';
import { flameGlow } from '../../../theme/flameArt.ts';
import { KAWAL_FLAME, type AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, space, text } = kawal;
  return StyleSheet.create({
    count: { ...text.greeting, ...KAWAL_FLAME.count, color: colors.text, textAlign: 'center' },
    texts: { gap: space.s4 },
    title: { ...text.sheetTitle, color: colors.text, textAlign: 'center' },
    body: { ...text.tourBody, color: colors.textMuted, textAlign: 'center' },
    track: {
      height: KAWAL_FLAME.bar,
      marginHorizontal: space.s24,
      borderRadius: radius.pill,
      overflow: 'hidden',
      backgroundColor: colors.surfaceSunken,
    },
    fill: { height: '100%', borderRadius: radius.pill, backgroundColor: flameGlow('orange') },
    week: {
      flexDirection: 'row',
      paddingVertical: space.s12,
      paddingHorizontal: space.s8,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceSunken,
    },
    cell: { flex: 1, alignItems: 'center', gap: space.s4 },
    cellLabel: { ...text.label, color: colors.textMuted },
    cellToday: { color: colors.text },
    cellFuture: { opacity: KAWAL_FLAME.futureOpacity },
    facts: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.s8 },
    fact: { ...text.chip, color: colors.textMuted },
  });
};
