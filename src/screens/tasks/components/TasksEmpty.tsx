import React from 'react';
import { Text, View } from 'react-native';
import { SlidersHorizontal, SquareCheck } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../tasks.styles.ts';

interface TasksEmptyProps {
  title: string;
  body: string;
  /** Keadaan "tidak ada tugas sesuai filter" (44:2220). */
  onReset?: { label: string; onPress: () => void };
}

export function TasksEmpty({ title, body, onReset }: TasksEmptyProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, tasks } = theme.kawal;
  return (
    <View style={styles.empty}>
      <View style={styles.emptyTile}>
        {onReset ? (
          <SlidersHorizontal size={tasks.emptyIcon} strokeWidth={2} color={colors.primary} />
        ) : (
          <SquareCheck size={tasks.emptyIcon} strokeWidth={2} color={colors.primary} />
        )}
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {onReset && <AppButton title={onReset.label} onPress={onReset.onPress} size="sm" />}
    </View>
  );
}
