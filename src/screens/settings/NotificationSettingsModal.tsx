import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { getLocaleTag } from '../../i18n/index.ts';
import { Bell, X, ShieldAlert, Timer, BatteryCharging } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation } from '../../features/device/motion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { createTestAlarm, getActiveAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { styles } from './notificationSettings.styles.ts';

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
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const [activeQueueCount, setActiveQueueCount] = useState<number>(() => {
    return getActiveAlarmQueue().length;
  });
  const [testStatus, setTestStatus] = useState<string | null>(null);

  const handleTestAlarm = () => {
    const draft = createTestAlarm(60_000, 'ALARM');
    setActiveQueueCount(getActiveAlarmQueue().length);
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
    <Modal visible={visible} transparent animationType={modalAnimation('slide')} onRequestClose={onClose}>
      <View style={styles.overlayBackdrop}>
        <View style={styles.modalContent}>
          {/* Drag Handle */}
          <View style={styles.handleContainer}>
            <View style={styles.handle} />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Bell size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.headerTitle}>{t('notif.modalTitle')}</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel={t('courses.close')}>
              <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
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

            {/* Card 2: Alat Diagnosa Uji Alarm 1 Menit */}
            <View style={styles.sectionCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Timer size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.sectionTitle}>{t('notif.testTitle')}</Text>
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
          </ScrollView>
        </View>
      </View>
      {alertElement}
    </Modal>
  );
}
