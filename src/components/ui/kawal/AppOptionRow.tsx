import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppOptionRowProps {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
}

/** Kartu satu-pilih dengan tanda bulat di kanan (16:2689). */
export const AppOptionRow: React.FC<AppOptionRowProps> = ({ title, subtitle, selected, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[styles.row, selected && styles.rowSelected]}
    >
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected && (
          <Check
            size={theme.kawal.settings.radioIcon}
            color={theme.kawal.colors.onPrimary}
            strokeWidth={3}
          />
        )}
      </View>
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, settings, text } = kawal;
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: settings.rowGap,
      padding: settings.rowPadding,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    rowSelected: {
      borderWidth: border.strong,
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    texts: { flex: 1, gap: settings.textGap },
    title: { ...text.itemTitle, color: colors.text },
    subtitle: { ...text.bodySmall, color: colors.textMuted },
    radio: {
      width: settings.radio,
      height: settings.radio,
      borderRadius: radius.pill,
      borderWidth: settings.radioBorder,
      borderColor: colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  });
};
