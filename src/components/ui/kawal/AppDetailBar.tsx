import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Pencil } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppDetailBarProps {
  title: string;
  onBack: () => void;
  backLabel: string;
  onEdit?: () => void;
  editLabel?: string;
}

/** Bilah layar detail: judul kecil di tengah, pensil di kanan (16:1477, 41:1695). */
export const AppDetailBar: React.FC<AppDetailBarProps> = ({ title, onBack, backLabel, onEdit, editLabel }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, courseDetail: layout } = useTheme().theme.kawal;
  return (
    <View style={styles.bar}>
      <Pressable style={styles.slot} onPress={onBack} accessibilityRole="button" accessibilityLabel={backLabel}>
        <ArrowLeft size={layout.backIcon} strokeWidth={2} color={colors.text} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      {onEdit ? (
        <Pressable
          style={[styles.slot, styles.slotRight]}
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={editLabel}
        >
          <Pencil size={layout.actionIcon} strokeWidth={2} color={colors.text} />
        </Pressable>
      ) : (
        <View style={styles.slot} />
      )}
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  bar: { height: kawal.size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slot: { width: kawal.size.touch, height: kawal.size.touch, justifyContent: 'center' },
  slotRight: { alignItems: 'flex-end' },
  title: { ...kawal.text.button, color: kawal.colors.textMuted },
});
