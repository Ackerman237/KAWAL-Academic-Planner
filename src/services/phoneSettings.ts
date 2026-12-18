import { Linking, Platform } from 'react-native';

/** Buka halaman Info Aplikasi di setelan HP (izin notifikasi, mulai otomatis, baterai). */
export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Setelan tidak bisa dibuka; tidak ada yang bisa dilakukan.
  }
}

/** Buka daftar optimasi baterai Android; bila gagal, jatuh ke Info Aplikasi. */
export async function openBatterySettings(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
      return;
    } catch {
      // Layar tidak tersedia di merek ini
    }
  }
  await openAppSettings();
}
