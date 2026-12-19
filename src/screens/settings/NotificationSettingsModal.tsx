import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { useTranslation } from 'react-i18next';
import { getLocaleTag } from '../../i18n/index.ts';
import { Bell, Timer, BatteryCharging } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KawalSheet } from '../../components/ui/KawalSheet.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { createAndRegisterTestAlarm, getActiveAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { isDeveloperModeEnabled } from '../../data/repositories/developerModeRepo.ts';
import { AlarmReadinessCard } from './components/AlarmReadinessCard.tsx';
import { createStyles } from './notificationSettings.styles.ts';

interface NotificationSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

const BRAND_TIPS = [
  { brand: 'Xiaomi / POCO (MIUI / HyperOS)', tipKey: 'notif.tipXiaomi' },
  { brand: 'Oppo / Realme (ColorOS / RealmeUI)', tipKey: 'notif.tipOppo' },
  { brand: 'Vivo / iQOO (Funtouch OS)', tipKey: 'notif.tipVivo' },
  { brand: 'Samsung (One UI)', tipKey: 'notif.tipSamsung' },
] as const;

export function NotificationSettingsModal({ visible, onClose }: NotificationSettingsModalProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const [activeQueueCount, setActiveQueueCount] = useState<number>(() => {
    return getActiveAlarmQueue().length;
  });
  const [testStatus, setTestStatus] = useState<string | null>(null);

  const handleTestAlarm = async () => {
    const { draft, registered } = await createAndRegisterTestAlarm(60_000, 'ALARM');
    setActiveQueueCount(getActiveAlarmQueue().length);
    if (!registered) {
      showAlert({
        title: t('notif.permissionDeniedTitle'),
        message: t('notif.permissionDeniedMessage'),
        variant: 'warning',
      });
      return;
    }
    setTestStatus(t('notif.testStarted'));
    showAlert({
      title: t('notif.testDoneTitle'),
      message: t('notif.testDoneMessage', {
        title: draft.title,
        time: new Date(draft.fireAt).toLocaleTimeString(getLocaleTag()),
      }),
      variant: 'success',
    });
  };

  return (
    <KawalSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('courses.close')}
      headerLeft={
        <View style={styles.headerLeft}>
          <Bell size={22} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.headerTitle}>{t('notif.modalTitle')}</Text>
        </View>
      }
    >
            {/* Card 1: Antrean Alarm Aktif */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{t('notif.queueTitle')}</Text>
              <Text style={styles.sectionDesc}>
                {t('notif.queueDesc')}
              </Text>
              <View style={styles.queueInfo}>
                <Text style={styles.queueInfoText}>{t('notif.queueActive')}</Text>
                <View style={styles.queueBadge}>
                  <Text style={styles.queueBadgeText}>{t('notif.queueCount', { count: activeQueueCount })}</Text>
                </View>
              </View>
            </View>

            {/* Card 2: Status izin alarm (menggantikan tes manual untuk pengguna biasa) */}
            <View style={styles.sectionCard}>
              <AlarmReadinessCard />
            </View>

            {/* Card 2b: Tes alarm 1 menit, hanya untuk developer (ketuk versi 7x di Tentang) */}
            {isDeveloperModeEnabled() && (
              <View style={styles.sectionCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Timer size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.sectionTitle}>{t('notif.devTestTitle')}</Text>
                </View>
                <Text style={styles.sectionDesc}>
                  {t('notif.testDesc')}
                </Text>
                <Pressable style={styles.testButton} onPress={handleTestAlarm} accessibilityLabel={t('notif.testA11y')}>
                  <Text style={styles.testButtonText}>
                    {testStatus ? t('notif.testReschedule') : t('notif.testSchedule')}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Card 3: Panduan Anti Pembunuhan Proses (dontkillmyapp) */}
            <View style={styles.sectionCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <BatteryCharging size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.sectionTitle}>{t('notif.batteryTitle')}</Text>
              </View>
              <Text style={styles.sectionDesc}>
                {t('notif.batteryDesc')}
              </Text>
              <View style={styles.brandList}>
                {BRAND_TIPS.map((item) => (
                  <View key={item.brand} style={styles.brandItem}>
                    <View style={styles.brandDot} />
                    <View style={styles.brandTextGroup}>
                      <Text style={styles.brandName}>{item.brand}</Text>
                      <Text style={styles.brandTip}>{t(item.tipKey)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
      {alertElement}
    </KawalSheet>
  );
}
