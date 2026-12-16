import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Button } from '../../../components/ui/Button.tsx';
import { Bell, Timer, BatteryCharging } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { Card } from '../../../components/ui/Card.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { createTestAlarm, getActiveAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { styles } from './notifications.styles.ts';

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

export default function NotificationsScreen() {
  const { showAlert, alertElement } = useKawalAlert();
  const [activeQueueCount, setActiveQueueCount] = useState<number>(() => getActiveAlarmQueue().length);
  const [testScheduled, setTestScheduled] = useState(false);

  const handleTestAlarm = () => {
    const draft = createTestAlarm(60_000, 'ALARM');
    setActiveQueueCount(getActiveAlarmQueue().length);
    setTestScheduled(true);
    showAlert({
      title: 'Uji Coba Berhasil Dijadwalkan',
      message: `Alarm uji coba "${draft.title}" telah ditambahkan ke antrean sistem (fire at ${new Date(
        draft.fireAt
      ).toLocaleTimeString('id-ID')}).`,
      variant: 'success',
    });
  };

  return (
    <SettingsPage
      title="Notifikasi & Alarm"
      subtitle="Pengingat kuliah, tugas, ujian"
      overlay={alertElement}
    >
      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.sectionTitle}>Antrean Pengingat Sistem</Text>
        </View>
        <Text style={styles.sectionDesc}>
          Semua pengingat disinkronkan secara otomatis ke jendela bergulir (rolling window 14 hari)
          sesuai jadwal kuliah dan tugas terdekat.
        </Text>
        <View style={styles.queueInfo}>
          <Text style={styles.queueInfoText}>Alarm aktif terjadwal:</Text>
          <View style={styles.queueBadge}>
            <Text style={styles.queueBadgeText}>{activeQueueCount} Terjadwal</Text>
          </View>
        </View>
      </Card>

      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <Timer size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.sectionTitle}>Tes Alarm 1 Menit</Text>
        </View>
        <Text style={styles.sectionDesc}>
          Pastikan perangkatmu dapat membangunkan layar dan membunyikan alarm saat ponsel dalam mode
          terkunci (Doze mode).
        </Text>
        <Button
          title={testScheduled ? 'Jadwalkan Ulang Tes' : 'Jadwalkan Tes Alarm'}
          onPress={handleTestAlarm}
        />
      </Card>

      <Card backgroundColor={THEME.colors.surfacePure}>
        <View style={styles.titleRow}>
          <BatteryCharging size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.sectionTitle}>Pastikan Pengingat Tidak Terlambat</Text>
        </View>
        <Text style={styles.sectionDesc}>
          Sistem optimasi baterai Android agresif mematikan proses di latar belakang. Ikuti
          pengaturan khusus untuk perangkatmu:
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
      </Card>
    </SettingsPage>
  );
}
