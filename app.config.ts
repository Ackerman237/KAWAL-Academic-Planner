import { ExpoConfig, ConfigContext } from 'expo/config';
import { BRAND } from './src/config/brand.ts';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: BRAND.appName,
  slug: BRAND.appSlug,
  version: '1.3.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  scheme: BRAND.urlScheme,
  icon: './assets/icon.png',
  newArchEnabled: true,
  splash: {
    // Gambar transparan: logo statis tidak ditampilkan, logo muncul lewat animasi splash di aplikasi.
    image: './assets/splash-blank.png',
    resizeMode: 'contain',
    // Gelap: sama dengan awal splash animasi (K kuning di atas tinta), tanpa kedipan krem.
    backgroundColor: '#171717',
  },
  android: {
    package: BRAND.appId,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#F5F0E6',
    },
    permissions: [
      // Android 13+ memberi USE_EXACT_ALARM otomatis (app jadwal/pengingat), sehingga alarm tepat waktu.
      // SCHEDULE_EXACT_ALARM hanya dipakai Android 12 ke bawah (ditandai maxSdkVersion 32 di manifest).
      'SCHEDULE_EXACT_ALARM',
      'USE_EXACT_ALARM',
      'RECEIVE_BOOT_COMPLETED',
      'POST_NOTIFICATIONS',
      // Memasang APK pembaruan yang diunduh dari rilis GitHub (popup "Pembaruan Tersedia").
      'REQUEST_INSTALL_PACKAGES',
    ],
    // Tidak dipakai kode (alarm memakai full-screen intent, berkas lewat document picker).
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    allowBackup: false,
  },
  ios: {
    bundleIdentifier: BRAND.appId,
    supportsTablet: false,
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
  ],
  experiments: {
    typedRoutes: true,
  },
});
