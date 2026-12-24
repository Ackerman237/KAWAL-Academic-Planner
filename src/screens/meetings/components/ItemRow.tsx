import React from 'react';
import { Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../meetings.styles.ts';

interface ItemRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
  onLongPress?: () => void;
  trailing?: LucideIcon;
  /** Bila diisi, ikon kanan jadi tombol sendiri. */
  onTrailingPress?: () => void;
  trailingLabel?: string;
}

/** Baris berikon: tautan, file, dan pilihan di lembar tambah (41:1722, 41:1742, 41:1319). */
export function ItemRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
  onLongPress,
  trailing: Trailing,
  onTrailingPress,
  trailingLabel,
}: ItemRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout, size } = useTheme().theme.kawal;
  const mark = Trailing && <Trailing size={layout.mark} strokeWidth={2} color={colors.textMuted} />;
  return (
    <Pressable
      style={styles.row}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
    >
      <Icon size={layout.icon} strokeWidth={2} color={colors.primary} />
      <View style={styles.rowTexts}>
        <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
        <Text style={styles.rowSub} numberOfLines={1}>{subtitle}</Text>
      </View>
      {mark && onTrailingPress ? (
        <Pressable
          onPress={onTrailingPress}
          hitSlop={(size.touch - layout.mark) / 2}
          accessibilityRole="button"
          accessibilityLabel={trailingLabel}
        >
          {mark}
        </Pressable>
      ) : (
        mark
      )}
    </Pressable>
  );
}
