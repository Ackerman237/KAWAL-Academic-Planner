import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Calendar } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../home.styles.ts';

export function EmptySchedule({ onAddCourse }: { onAddCourse?: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Calendar size={32} strokeWidth={1.75} color={theme.kawal.colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{t('home.emptyScheduleTitle')}</Text>
      <Text style={[styles.emptyBody, styles.emptyCentered]}>{t('home.emptyScheduleBody')}</Text>
      {onAddCourse && <AppButton title={t('home.addCourse')} onPress={onAddCourse} size="sm" />}
    </View>
  );
}
