import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, about, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: about.top,
      paddingBottom: about.bottom,
      gap: about.gap,
    },
    identity: { alignItems: 'center', gap: about.identityGap, paddingVertical: about.identityPadding },
    logo: { width: about.logo, height: about.logo },
    name: { ...text.cardTitle, color: colors.text },
    tagline: { ...text.bodyMedium, color: colors.textMuted },
    card: {
      padding: about.cardPadding,
      gap: about.cardGap,
      borderRadius: radius.card,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    description: { ...text.bodyMedium, color: colors.text },
    cardTitle: { ...text.itemTitle, color: colors.text },
    cardBody: { ...text.bodySmall, color: colors.textMuted },
    version: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: about.cardPadding,
      paddingVertical: about.versionPaddingY,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    versionLabel: { ...text.buttonSmall, color: colors.textMuted },
    versionValue: { ...text.buttonSmall, color: colors.text },
    devMessage: { ...text.bodySmall, color: colors.textMuted, textAlign: 'center' },
  });
};
