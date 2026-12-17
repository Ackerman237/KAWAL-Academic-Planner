import React, { useEffect } from 'react';
import { Stack, Redirect, SplashScreen, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/i18n/index.ts';
import { THEME } from '../src/theme/tokens.ts';
import { useOnboardingStatus } from '../src/hooks/useOnboardingStatus.ts';
import { useAppFonts } from '../src/hooks/useAppFonts.ts';
import {
  configureNotificationHandler,
  ensureAlarmPermission,
  registerNotificationActions,
} from '../src/services/alarmScheduler.ts';
import { reconcileAlarmQueue } from '../src/data/repositories/alarmQueueRepo.ts';
import { appStorage } from '../src/data/storage/appStorage.ts';
import { warmUpSounds } from '../src/features/sound/soundEngine.ts';

const PERMISSION_ASKED_KEY = 'permissions.notificationAsked';

// Tahan splash screen sampai status onboarding selesai dibaca
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const { status } = useOnboardingStatus();
  const fontsReady = useAppFonts();

  // Saat aplikasi dibuka: pasang handler notifikasi foreground dan sinkronkan ulang
  // alarm ke OS (jadwal bisa hilang setelah reboot atau data berubah).
  useEffect(() => {
    configureNotificationHandler();
    warmUpSounds();
    // Pembukaan pertama: minta izin notifikasi (satu-satunya izin yang dipakai app).
    if (!appStorage.getBoolean(PERMISSION_ASKED_KEY)) {
      appStorage.setBoolean(PERMISSION_ASKED_KEY, true);
      void ensureAlarmPermission();
    }
    reconcileAlarmQueue();
    return registerNotificationActions((route) => router.push(route as never));
  }, [router]);

  useEffect(() => {
    if (status !== 'loading' && fontsReady) {
      SplashScreen.hideAsync();
    }
  }, [status, fontsReady]);

  if (status === 'loading' || !fontsReady) {
    return null;
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: THEME.colors.paper }}>
      <StatusBar style={THEME.isDark ? 'light' : 'dark'} backgroundColor={THEME.colors.paper} />
      {status === 'pending' && <Redirect href="/onboarding" />}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: THEME.colors.paper },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="settings/index" options={{ headerShown: false }} />
        <Stack.Screen name="settings/backup" options={{ headerShown: false }} />
        <Stack.Screen name="settings/appearance" options={{ headerShown: false }} />
        <Stack.Screen name="settings/language" options={{ headerShown: false }} />
        <Stack.Screen name="settings/sound" options={{ headerShown: false }} />
        <Stack.Screen name="settings/performance" options={{ headerShown: false }} />
        <Stack.Screen name="settings/notifications" options={{ headerShown: false }} />
        <Stack.Screen name="settings/semester" options={{ headerShown: false }} />
        <Stack.Screen name="settings/about" options={{ headerShown: false }} />
        <Stack.Screen name="course/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="modals/conflict-warning"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            headerShown: false,
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
