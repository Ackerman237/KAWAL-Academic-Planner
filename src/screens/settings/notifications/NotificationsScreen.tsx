import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { createAndRegisterTestAlarm, getActiveAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { isFlameReminderOn, setFlameReminder } from '../../../data/repositories/flameRepo.ts';
import { syncFlameReminder } from '../../../services/flameReminder.ts';
import type { ReadinessId, ReadinessItem } from '../../../domain/alarmReadiness.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { getLocaleTag } from '../../../i18n/index.ts';
import { checkAlarmReadiness } from '../../../services/alarmReadiness.ts';
import {
  canShowFullScreenAlarm,
  isFullScreenAlarmEnabled,
  openFullScreenAlarmSettings,
  setFullScreenAlarm,
} from '../../../services/nativeAlarm.ts';
import { openAppSettings } from '../../../services/phoneSettings.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { BatteryCard } from './components/BatteryCard.tsx';
import { ReadinessCard } from './components/ReadinessCard.tsx';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from './notifications.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

type DialogKind = 'permission' | 'fullScreen' | null;

/** Layar Notifikasi (24:9836; izin ditolak 24:9876). */
export default function NotificationsScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const [items, setItems] = useState<ReadinessItem[] | null>(null);
  const [fullScreenWanted, setFullScreenWanted] = useState(true);
  const [flameReminder, setFlameReminderOn] = useState(isFlameReminderOn);
  const [queueCount, setQueueCount] = useState(() => getActiveAlarmQueue().length);
  const [testScheduled, setTestScheduled] = useState(false);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const fullScreenAllowed = items?.find((item) => item.id === 'fullScreen')?.ok ?? true;
  // Baru menyala bila izin Android juga ada; tanpa izin itu layar penuhnya tidak akan muncul.
  const fullScreen = fullScreenWanted && fullScreenAllowed;
  const status = items?.map((item) => (item.id === 'fullScreen' ? { ...item, ok: fullScreen } : item)) ?? null;

  const refresh = useCallback(() => {
    void checkAlarmReadiness().then(setItems);
  }, []);

  useEffect(() => {
    refresh();
    void isFullScreenAlarmEnabled().then(setFullScreenWanted);
    // Izin bisa berubah selagi pengguna berada di Setelan HP.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const fix = (id: ReadinessId) => {
    if (id === 'notifications') setDialog('permission');
    else changeFullScreen(true);
  };

  const changeFullScreen = (next: boolean) => {
    setFullScreenWanted(next);
    void setFullScreenAlarm(next);
    // Android hanya mengizinkannya lewat Setelan HP; sepulangnya, status dibaca ulang.
    if (next && !fullScreenAllowed) openFullScreenAlarmSettings();
  };

  const toggleFlameReminder = () => {
    const next = !flameReminder;
    setFlameReminderOn(next);
    setFlameReminder(next);
    void syncFlameReminder();
  };

  const testAlarm = async () => {
    if (fullScreenWanted && !(await canShowFullScreenAlarm())) {
      setDialog('fullScreen');
      return;
    }
    const { draft, registered } = await createAndRegisterTestAlarm(60_000, 'ALARM');
    setQueueCount(getActiveAlarmQueue().length);
    refresh();
    if (!registered) {
      setDialog('permission');
      return;
    }
    setTestScheduled(true);
    const time = new Date(draft.fireAt).toLocaleTimeString(getLocaleTag(), { hour: '2-digit', minute: '2-digit' });
    showToast(t('notif.testDoneMessage', { time }));
  };

  const confirmDialog = () => {
    if (dialog === 'permission') void openAppSettings();
    else openFullScreenAlarmSettings();
    setDialog(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.notifications')} onBack={() => router.back()} backLabel={t('settings.back')} />

        <ReadinessCard items={status} onFix={fix} />

        <Pressable
          style={[styles.card, styles.switchCard]}
          onPress={() => changeFullScreen(!fullScreen)}
          accessibilityRole="switch"
          accessibilityState={{ checked: fullScreen }}
          accessibilityLabel={t('notif.fullScreenCardTitle')}
        >
          <View style={styles.switchTexts}>
            <Text style={styles.cardTitle}>{t('notif.fullScreenCardTitle')}</Text>
            <Text style={styles.cardBody}>{t('notif.fullScreenCardDesc')}</Text>
          </View>
          <AppSwitch value={fullScreen} size="lg" />
        </Pressable>

        <Pressable
          style={[styles.card, styles.switchCard]}
          onPress={toggleFlameReminder}
          accessibilityRole="switch"
          accessibilityState={{ checked: flameReminder }}
          accessibilityLabel={t('flame.settingTitle')}
        >
          <View style={styles.switchTexts}>
            <Text style={styles.cardTitle}>{t('flame.settingTitle')}</Text>
            <Text style={styles.cardBody}>{t('flame.settingDesc')}</Text>
          </View>
          <AppSwitch value={flameReminder} size="lg" />
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('notif.queueTitle')}</Text>
          <Text style={styles.cardBody}>{t('notif.queueDesc')}</Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{t('notif.queueCount', { count: queueCount })}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('notif.testTitle')}</Text>
          <Text style={styles.cardBody}>{t('notif.testDesc')}</Text>
          <AppButton
            title={testScheduled ? t('notif.testReschedule') : t('notif.testSchedule')}
            variant="secondary"
            onPress={() => void testAlarm()}
          />
        </View>

        <BatteryCard />
      </FadeScrollView>

      <AppDialog
        visible={dialog !== null}
        onClose={() => setDialog(null)}
        closeLabel={t('actions.cancel')}
        title={t(dialog === 'fullScreen' ? 'notif.fullScreenTitle' : 'notif.permissionDeniedTitle')}
        message={t(dialog === 'fullScreen' ? 'notif.fullScreenMessage' : 'notif.permissionDeniedMessage')}
        icon={<TriangleAlert size={backup.dialogIcon} color={colors.warning} />}
        tone="warning"
      >
        <AppButton
          title={t(dialog === 'fullScreen' ? 'notif.fullScreenOpen' : 'notif.openAppSettings')}
          size="md"
          onPress={confirmDialog}
        />
        <Pressable style={styles.later} onPress={() => setDialog(null)} accessibilityRole="button">
          <Text style={styles.laterText}>{t('notif.later')}</Text>
        </Pressable>
      </AppDialog>
      <ScreenTips screen="notifications" paused={dialog !== null} />
    </SafeAreaView>
  );
}
