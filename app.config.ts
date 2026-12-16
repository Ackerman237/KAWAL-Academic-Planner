import { ExpoConfig, ConfigContext } from 'expo/config';
import { BRAND } from './src/config/brand.ts';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: BRAND.appName,
  slug: BRAND.appSlug,
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  scheme: BRAND.urlScheme,
  newArchEnabled: true,
  splash: {
    resizeMode: 'contain',
    backgroundColor: '#F5F0E6',
  },
  android: {
    // 'pan': jendela tidak mengecil saat keyboard muncul, jadi tab bar dan tombol + tidak ikut terangkat.
    softwareKeyboardLayoutMode: 'pan',
    package: BRAND.appId,
    adaptiveIcon: {
      backgroundColor: '#F5F0E6',
    },
    permissions: [
      'SCHEDULE_EXACT_ALARM',
      'RECEIVE_BOOT_COMPLETED',
      'POST_NOTIFICATIONS',
    ],
  },
  ios: {
    bundleIdentifier: BRAND.appId,
    supportsTablet: false,
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-notifications',
  ],
  extra: {
    // Web Client ID bersifat publik (bukan rahasia). Client secret TIDAK dipakai di aplikasi.
    googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID ?? '',
  },
  experiments: {
    typedRoutes: true,
  },
});
