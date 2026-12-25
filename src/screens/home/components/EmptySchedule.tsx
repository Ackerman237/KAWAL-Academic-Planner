import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppKayoEmpty } from '../../../components/ui/kawal/AppKayo.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../home.styles.ts';

export function EmptySchedule({ onAddCourse }: { onAddCourse?: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  return (
    <View style={styles.emptyCard}>
      <AppKayoEmpty mood="sleepy" item="cup" />
      <Text style={styles.emptyTitle}>{t('home.emptyScheduleTitle')}</Text>
      <Text style={[styles.emptyBody, styles.emptyCentered]}>{t('home.emptyScheduleBody')}</Text>
      {onAddCourse && <AppButton title={t('home.addCourse')} onPress={onAddCourse} size="sm" />}
    </View>
  );
}
