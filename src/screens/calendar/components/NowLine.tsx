import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../calendar.styles.ts';

/** Garis jam sekarang di antara isi linimasa hari ini. */
export function NowLine({ time }: { time: string }) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.nowRow} accessible accessibilityLabel={t('calendar.nowA11y', { time })}>
      <Text style={styles.nowTime}>{time}</Text>
      <View style={styles.nowSpine}>
        <View style={styles.nowDot} />
      </View>
      <View style={styles.nowLine} />
    </View>
  );
}
