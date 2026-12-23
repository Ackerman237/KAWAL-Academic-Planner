import React from 'react';
import { Text, View } from 'react-native';
import { SquareCheck } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../tasks.styles.ts';

export function TasksEmpty({ title, body }: { title: string; body: string }) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, tasks } = theme.kawal;
  return (
    <View style={styles.empty}>
      <View style={styles.emptyTile}>
        <SquareCheck size={tasks.emptyIcon} strokeWidth={2} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}
