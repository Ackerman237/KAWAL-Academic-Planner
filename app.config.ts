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
    image: './assets/splash-blank.png',
    resizeMode: 'contain',
    backgroundColor: '#264236',
  },
  android: {
    package: BRAND.appId,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#264236',
      monochromeImage: './assets/adaptive-icon-mono.png',
    },
    permissions: [
      'SCHEDULE_EXACT_ALARM',
      'USE_EXACT_ALARM',
      'RECEIVE_BOOT_COMPLETED',
      'POST_NOTIFICATIONS',
      'REQUEST_INSTALL_PACKAGES',
    ],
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
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#264236' }],
  ],
  extra: {
    // Web Client ID bersifat publik (bukan rahasia). Client secret TIDAK dipakai di aplikasi.
    googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID ?? '',
  },
  experiments: {
    typedRoutes: true,
  },
});
