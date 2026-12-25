import React from 'react';
import { Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../profile.styles.ts';

interface ProfileRowProps {
  icon: LucideIcon;
  title: string;
  value: string;
  filled?: boolean;
  right?: React.ReactNode;
  onPress: () => void;
}

export function ProfileRow({ icon: Icon, title, value, filled = true, right, onPress }: ProfileRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, profileData } = useTheme().theme.kawal;
  return (
    <Pressable
      onPress={onPress}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${value}`}
    >
      <View style={[styles.tile, filled && styles.tileFilled]}>
        <Icon size={profileData.icon} color={filled ? colors.primary : colors.textMuted} strokeWidth={2} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>
      </View>
      {right}
    </Pressable>
  );
}
