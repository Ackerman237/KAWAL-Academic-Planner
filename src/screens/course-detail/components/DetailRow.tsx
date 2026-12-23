import React from 'react';
import { Text, View } from 'react-native';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../courseDetail.styles.ts';

interface DetailRowProps {
  title: string;
  subtitle?: string;
  note?: string;
  right: string;
}

/** Baris jadwal, ujian, dan riwayat di detail mata kuliah. */
export function DetailRow({ title, subtitle, note, right }: DetailRowProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={styles.rowMain}>
        <Text style={styles.rowTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
        {!!note && <Text style={styles.rowSubtitle}>{note}</Text>}
      </View>
      <Text style={styles.rowRight}>{right}</Text>
    </View>
  );
}
