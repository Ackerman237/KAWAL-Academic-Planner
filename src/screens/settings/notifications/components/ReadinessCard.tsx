import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Smartphone, TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { isAlarmReady, type ReadinessId, type ReadinessItem } from '../../../../domain/alarmReadiness.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../notifications.styles.ts';

const MISSING_ICON = { notifications: TriangleAlert, fullScreen: Smartphone } as const;

export const ReadinessCard: React.FC<{ items: ReadinessItem[] | null; onFix: (id: ReadinessId) => void }> = ({
  items,
  onFix,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors, notif } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const ready = items !== null && isAlarmReady(items);

  return (
    <View style={[styles.card, styles.statusCard]}>
      <Text style={styles.cardTitle}>{t('notif.readyTitle')}</Text>
      <Text style={styles.cardBody}>{ready ? t('notif.readyAllOk') : t('notif.readyDesc')}</Text>
      {(items ?? []).map((item) => {
        const Icon = item.ok ? Check : MISSING_ICON[item.id];
        return (
          <View key={item.id} style={styles.statusRow}>
            <View style={[styles.tile, item.ok ? styles.tileReady : styles.tileMissing]}>
              <Icon size={notif.tileIcon} color={item.ok ? colors.success : colors.warning} />
            </View>
            <View style={styles.statusTexts}>
              <Text style={styles.statusLabel}>{t(`notif.ready.${item.id}.label`)}</Text>
              <Text style={styles.statusValue}>{item.ok ? t('notif.readyOn') : t('notif.readyOff')}</Text>
            </View>
            {!item.ok && (
              <Pressable style={styles.fixButton} onPress={() => onFix(item.id)} accessibilityRole="button">
                <Text style={styles.fixLabel}>{t('notif.readyFix')}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
};
