import React, { useCallback, useEffect, useState } from 'react';
import { AppState, View, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react-native';
import { Badge } from '../../../components/ui/Badge.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { isAlarmReady, type ReadinessId, type ReadinessItem } from '../../../domain/alarmReadiness.ts';
import { checkAlarmReadiness } from '../../../services/alarmReadiness.ts';
import { openAppSettings } from '../../../services/phoneSettings.ts';
import { openFullScreenAlarmSettings } from '../../../services/nativeAlarm.ts';
import { createStyles } from './alarmReadiness.styles.ts';

const FIX_ACTION: Record<ReadinessId, () => void> = {
  notifications: () => void openAppSettings(),
  fullScreen: openFullScreenAlarmSettings,
};

/**
 * Isi kartu "Status Alarm": menunjukkan apakah izin yang dibutuhkan sudah aktif.
 * Pengguna tidak perlu menjadwalkan alarm uji; status dibaca ulang setiap app kembali dibuka.
 * Pembungkus kartu (Card / sectionCard) disediakan layar pemakai.
 */
export function AlarmReadinessCard() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [items, setItems] = useState<ReadinessItem[] | null>(null);

  const refresh = useCallback(() => {
    void checkAlarmReadiness().then(setItems);
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const ready = items !== null && isAlarmReady(items);

  return (
    <View>
      <View style={styles.titleRow}>
        <ShieldCheck size={18} color={THEME.colors.ink} strokeWidth={2.5} />
        <Text style={styles.title}>{t('notif.readyTitle')}</Text>
      </View>
      <Text style={styles.desc}>{ready ? t('notif.readyAllOk') : t('notif.readyDesc')}</Text>
      <View style={styles.list}>
        {(items ?? []).map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>{t(`notif.ready.${item.id}.label`)}</Text>
              {!item.ok && <Text style={styles.rowHint}>{t(`notif.ready.${item.id}.hint`)}</Text>}
            </View>
            <View style={styles.rowAction}>
              <Badge label={item.ok ? t('notif.readyOn') : t('notif.readyOff')} variant={item.ok ? 'mint' : 'coral'} />
              {!item.ok && <Button size="sm" title={t('notif.readyFix')} onPress={FIX_ACTION[item.id]} />}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
