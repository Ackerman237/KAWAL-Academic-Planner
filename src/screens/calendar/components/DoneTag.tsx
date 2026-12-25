import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../calendar.styles.ts';

/** Penanda jadwal hari ini yang jamnya sudah lewat. */
export function DoneTag() {
  const styles = useThemedStyles(createStyles);
  const { colors, calendar } = useTheme().theme.kawal;
  const { t } = useTranslation();
  return (
    <View style={styles.doneTag}>
      <Check size={calendar.doneIcon} strokeWidth={2.4} color={colors.success} />
      <Text style={styles.doneText}>{t('calendar.doneTag')}</Text>
    </View>
  );
}
