import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import { AppTimeSheet } from './AppTimeSheet.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime } from '../../../domain/time.ts';

interface AppTimePairProps {
  startMin: number;
  endMin: number;
  onStart: (startMin: number) => void;
  onEnd: (endMin: number) => void;
  startLabel: string;
  endLabel: string;
  /** Pesan galat; bingkai "Selesai" ikut merah. */
  error?: string;
}

/** Kartu "Mulai" dan "Selesai" tanpa ikon (26:11042, 26:11141). */
export const AppTimePair: React.FC<AppTimePairProps> = ({ startMin, endMin, onStart, onEnd, startLabel, endLabel, error }) => {
  const styles = useThemedStyles(createStyles);
  const [editing, setEditing] = useState<'start' | 'end' | null>(null);

  const box = (side: 'start' | 'end', label: string, value: number) => (
    <Pressable
      style={[styles.box, side === 'end' && error !== undefined && styles.invalid]}
      onPress={() => setEditing(side)}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${formatMinutesToTime(value)}`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{formatMinutesToTime(value)}</Text>
    </Pressable>
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {box('start', startLabel, startMin)}
        {box('end', endLabel, endMin)}
      </View>
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
      <AppTimeSheet visible={editing === 'start'} value={startMin} onChange={onStart} onClose={() => setEditing(null)} />
      <AppTimeSheet visible={editing === 'end'} value={endMin} onChange={onEnd} onClose={() => setEditing(null)} />
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  wrap: { gap: kawal.form.errorGap },
  row: { flexDirection: 'row', gap: kawal.space.s8 },
  box: {
    flex: 1,
    height: kawal.form.timeCard,
    justifyContent: 'center',
    paddingHorizontal: kawal.form.pickerPadding,
    borderRadius: kawal.radius.field,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    backgroundColor: kawal.colors.surface,
  },
  invalid: { borderColor: kawal.colors.danger },
  label: { ...kawal.text.timeLabel, color: kawal.colors.textMuted },
  value: { ...kawal.text.timeValue, color: kawal.colors.text },
  error: { ...kawal.text.label, color: kawal.colors.danger },
});
