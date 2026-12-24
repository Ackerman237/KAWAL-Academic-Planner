import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../calendar.styles.ts';

/** Garis jam sekarang di antara isi linimasa hari ini. */
export function NowLine({ time, linked }: { time: string; /** Ada jadwal di bawahnya. */ linked?: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { nowDash } = useTheme().theme.kawal.calendar;
  const { t } = useTranslation();
  return (
    <View style={[styles.nowRow, linked && styles.nowRowLinked]} accessible accessibilityLabel={t('calendar.nowA11y', { time })}>
      <Text style={styles.nowTime}>{time}</Text>
      <View style={styles.nowSpine}>
        <View style={styles.nowDot} />
        {linked && (
          <View style={styles.nowLink}>
            {Array.from({ length: nowDash.count }, (_, i) => <View key={i} style={styles.nowDash} />)}
          </View>
        )}
      </View>
      <View style={styles.nowLine} />
    </View>
  );
}
