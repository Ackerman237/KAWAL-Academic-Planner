import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `md` untuk pilihan segmen (mis. prioritas), `sm` untuk filter dan pengingat. */
  size?: 'sm' | 'md';
  /** Mengisi lebar rata dalam satu baris. */
  fill?: boolean;
  /** Lencana angka merah (mis. jumlah mendesak). */
  count?: number;
  /** Ikon di kiri label. */
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export const AppChip: React.FC<AppChipProps> = ({
  label,
  selected,
  onPress,
  size = 'sm',
  fill = false,
  count,
  icon,
  style,
  labelStyle,
}) => {
  const styles = useThemedStyles(createStyles);
  const showCount = count !== undefined && count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.base,
        styles[size],
        selected ? styles.selected : styles.idle,
        showCount && styles.withCount,
        fill && styles.fill,
        style,
      ]}
    >
      {icon}
      <Text style={[size === 'md' ? styles.labelMd : styles.labelSm, selected ? styles.onSelected : styles.onIdle, labelStyle]}>
        {label}
      </Text>
      {showCount && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: kawal.space.s8,
    borderRadius: kawal.radius.pill,
    borderWidth: kawal.border.thin,
  },
  sm: { paddingHorizontal: kawal.space.s16, paddingVertical: 9 },
  md: { paddingHorizontal: kawal.space.s16, paddingVertical: kawal.space.s12 },
  withCount: { paddingRight: 10 },
  fill: { flex: 1 },
  selected: { backgroundColor: kawal.colors.primary, borderColor: kawal.colors.primary },
  idle: { backgroundColor: kawal.colors.surface, borderColor: kawal.colors.line },
  labelSm: kawal.text.chip,
  labelMd: kawal.text.buttonSmall,
  onSelected: { color: kawal.colors.onPrimary },
  onIdle: { color: kawal.colors.textMuted },
  badge: {
    minWidth: kawal.size.badge,
    height: kawal.size.badge,
    borderRadius: kawal.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kawal.colors.danger,
  },
  badgeText: { ...kawal.text.badge, color: kawal.colors.onPrimary },
});
