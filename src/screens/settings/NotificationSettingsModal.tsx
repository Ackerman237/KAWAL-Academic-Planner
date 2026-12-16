import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
} from 'react-native';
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
  {
    brand: 'Xiaomi / POCO (MIUI / HyperOS)',
    tip: 'Buka Info Aplikasi > Autostart (Mulai Otomatis) aktifkan. Ubah Penghemat Baterai ke "Tidak ada pembatasan".',
  },
  {
    brand: 'Oppo / Realme (ColorOS / RealmeUI)',
    tip: 'Pengaturan > Baterai > Penggunaan Baterai Aplikasi > Izinkan aktivitas latar belakang & Izinkan mulai otomatis.',
  },
  {
    brand: 'Vivo / iQOO (Funtouch OS)',
    tip: 'Pengaturan > Baterai > Pengelolaan konsumsi daya tinggi di latar belakang > Aktifkan izin untuk aplikasi ini.',
  },
  {
    brand: 'Samsung (One UI)',
    tip: 'Pengaturan > Perawatan Perangkat > Baterai > Batas Penggunaan Latar Belakang > Tambahkan ke "Aplikasi tidak pernah tidur".',
  },
];

export function NotificationSettingsModal({ visible, onClose }: NotificationSettingsModalProps) {
  const { showAlert, alertElement } = useKawalAlert();
  const [activeQueueCount, setActiveQueueCount] = useState<number>(() => {
    return getActiveAlarmQueue().length;
  });
  const [testStatus, setTestStatus] = useState<string | null>(null);

  const handleTestAlarm = () => {
    const draft = createTestAlarm(60_000, 'ALARM');
    setActiveQueueCount(getActiveAlarmQueue().length);
    setTestStatus('Alarm uji dijadwalkan dalam 1 menit!');
    showAlert({
      title: 'Uji Coba Berhasil Dijadwalkan',
      message: `Alarm uji coba "${draft.title}" telah ditambahkan ke antrean sistem (fire at ${new Date(
        draft.fireAt
      ).toLocaleTimeString('id-ID')}).`,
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
              <Text style={styles.headerTitle}>Pengingat & Alarm</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Tutup">
              <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Card 1: Antrean Alarm Aktif */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Antrean Pengingat Sistem</Text>
              <Text style={styles.sectionDesc}>
                Semua pengingat disinkronkan secara otomatis ke jendela bergulir (rolling window 14 hari) sesuai jadwal kuliah dan tugas terdekat.
              </Text>
              <View style={styles.queueInfo}>
                <Text style={styles.queueInfoText}>Alarm aktif terjadwal:</Text>
                <View style={styles.queueBadge}>
                  <Text style={styles.queueBadgeText}>{activeQueueCount} Terjadwal</Text>
                </View>
              </View>
            </View>

            {/* Card 2: Alat Diagnosa Uji Alarm 1 Menit */}
            <View style={styles.sectionCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Timer size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.sectionTitle}>Tes Alarm 1 Menit</Text>
              </View>
              <Text style={styles.sectionDesc}>
                Gunakan fitur ini untuk memastikan perangkatmu dapat membangunkan layar dan membunyikan alarm saat ponsel dalam mode terkunci (Doze mode).
              </Text>
              <Pressable style={styles.testButton} onPress={handleTestAlarm} accessibilityLabel="Jadwalkan tes alarm 1 menit">
                <Text style={styles.testButtonText}>
                  {testStatus ? 'Jadwalkan Ulang Tes' : 'Jadwalkan Tes Alarm'}
                </Text>
              </Pressable>
            </View>

            {/* Card 3: Panduan Anti Pembunuhan Proses (dontkillmyapp) */}
            <View style={styles.sectionCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <BatteryCharging size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.sectionTitle}>Pastikan Pengingat Tidak Terlambat</Text>
              </View>
              <Text style={styles.sectionDesc}>
                Sistem optimasi baterai Android agresif mematikan proses di latar belakang. Ikuti pengaturan khusus untuk perangkatmu:
              </Text>
              <View style={styles.brandList}>
                {BRAND_TIPS.map((item) => (
                  <View key={item.brand} style={styles.brandItem}>
                    <View style={styles.brandDot} />
                    <View style={styles.brandTextGroup}>
                      <Text style={styles.brandName}>{item.brand}</Text>
                      <Text style={styles.brandTip}>{item.tip}</Text>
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
