import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../components/ui/Button.tsx';
import { Bell, Timer, BatteryCharging, ChevronDown, ChevronUp } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Card } from '../../../components/ui/Card.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { createAndRegisterTestAlarm, getActiveAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { openAppSettings, openBatterySettings } from '../../../services/phoneSettings.ts';
import { canShowFullScreenAlarm, openFullScreenAlarmSettings } from '../../../services/nativeAlarm.ts';
import { getLocaleTag } from '../../../i18n/index.ts';
import { isDeveloperModeEnabled } from '../../../data/repositories/developerModeRepo.ts';
import { AlarmReadinessCard } from '../components/AlarmReadinessCard.tsx';
import { createStyles } from './notifications.styles.ts';

const BRAND_TIPS = [
  { brand: 'Xiaomi / POCO (MIUI / HyperOS)', tipKey: 'notif.tipXiaomi' },
  { brand: 'Oppo / Realme (ColorOS / RealmeUI)', tipKey: 'notif.tipOppo' },
  { brand: 'Vivo / iQOO (Funtouch OS)', tipKey: 'notif.tipVivo' },
  { brand: 'Samsung (One UI)', tipKey: 'notif.tipSamsung' },
] as const;
export default function NotificationsScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { showAlert, alertElement } = useKawalAlert();
  const { t } = useTranslation();
  const [activeQueueCount, setActiveQueueCount] = useState<number>(() => getActiveAlarmQueue().length);
  const [testScheduled, setTestScheduled] = useState(false);
  const [showBrandTips, setShowBrandTips] = useState(false);

  const handleTestAlarm = async () => {
    if (!(await canShowFullScreenAlarm())) {
      showAlert({
        title: t('notif.fullScreenTitle'),
        message: t('notif.fullScreenMessage'),
        variant: 'info',
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('notif.fullScreenOpen'),
        onConfirm: openFullScreenAlarmSettings,
      });
      return;
    }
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
    setTestScheduled(true);
    showAlert({
      title: t('notif.testDoneTitle'),
      message: t('notif.testDoneMessage', {
        title: draft.title,
        time: new Date(draft.fireAt).toLocaleTimeString(getLocaleTag(), { hour: '2-digit', minute: '2-digit' }),
      }),
      variant: 'success',
    });
  };

  return (
    <SettingsPage
      title={t('settings.notifications')}
      subtitle={t('settings.notificationsSub')}
      overlay={alertElement}
    >
      <Card backgroundColor={THEME.colors.surfacePure}>
        <AlarmReadinessCard />
      </Card>

      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.sectionTitle}>{t('notif.queueTitle')}</Text>
        </View>
        <Text style={styles.sectionDesc}>
          {t('notif.queueDesc')}
        </Text>
        <View style={styles.queueInfo}>
          <Text style={styles.queueInfoText}>{t('notif.queueActive')}</Text>
          <View style={styles.queueBadge}>
            <Text style={styles.queueBadgeText}>{t('notif.queueCount', { count: activeQueueCount })}</Text>
          </View>
        </View>
      </Card>

      {isDeveloperModeEnabled() && (
        <Card backgroundColor={THEME.colors.surfacePure}>
          <View style={styles.titleRow}>
            <Timer size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.sectionTitle}>{t('notif.devTestTitle')}</Text>
          </View>
          <Text style={styles.sectionDesc}>
            {t('notif.testDesc')}
          </Text>
          <Button
            title={testScheduled ? t('notif.testReschedule') : t('notif.testSchedule')}
            onPress={handleTestAlarm}
          />
        </Card>
      )}

      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <BatteryCharging size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.sectionTitle}>{t('notif.batteryTitle')}</Text>
        </View>
        <Text style={styles.sectionDesc}>
          {t('notif.batteryDesc')}
        </Text>
        <View style={styles.actionRow}>
          <Button title={t('notif.openBattery')} variant="secondary" onPress={openBatterySettings} />
          <Button title={t('notif.openAppSettings')} variant="secondary" onPress={openAppSettings} />
        </View>
        <Pressable
          style={styles.brandToggleRow}
          onPress={() => {
            layoutAnimateNext();
            setShowBrandTips((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityState={{ expanded: showBrandTips }}
        >
          <Text style={styles.brandToggleText}>{t('notif.batteryTipsToggle')}</Text>
          {showBrandTips ? (
            <ChevronUp size={16} color={THEME.colors.ink} strokeWidth={2.5} />
          ) : (
            <ChevronDown size={16} color={THEME.colors.ink} strokeWidth={2.5} />
          )}
        </Pressable>
        {showBrandTips && (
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
        )}
      </Card>
    </SettingsPage>
  );
}
