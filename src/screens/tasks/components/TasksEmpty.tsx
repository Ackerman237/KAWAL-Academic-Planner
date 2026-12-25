import React from 'react';
import { Text, View } from 'react-native';
import { AppKayoEmpty } from '../../../components/ui/kawal/AppKayo.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { KayoLook } from '../../../theme/kayoArt.ts';
import { createStyles } from '../tasks.styles.ts';

interface TasksEmptyProps {
  title: string;
  body: string;
  kayo: KayoLook;
  /** Keadaan "tidak ada tugas sesuai filter" (44:2220). */
  onReset?: { label: string; onPress: () => void };
}

export function TasksEmpty({ title, body, kayo, onReset }: TasksEmptyProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.empty}>
      <AppKayoEmpty {...kayo} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {onReset && <AppButton title={onReset.label} onPress={onReset.onPress} size="sm" />}
    </View>
  );
}
