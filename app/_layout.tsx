import { View } from 'react-native';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Stack, Redirect, SplashScreen, useNavigationContainerRef, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getLinkingURL } from 'expo-linking';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/i18n/index.ts';
import { noteTouch, useFlameKeeper } from '../src/features/flame/useFlameKeeper.ts';
import { useWidgetSync } from '../src/features/widget/useWidgetSync.ts';
import { useAutoBackup } from '../src/features/backup/useAutoBackup.ts';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider.tsx';
import { useOnboardingStatus } from '../src/hooks/useOnboardingStatus.ts';
import { useMotion } from '../src/features/device/useMotion.ts';
import { whenRouterReady } from '../src/features/device/routerReady.ts';
import { useAppFonts } from '../src/hooks/useAppFonts.ts';
import {
  configureNotificationHandler,
  ensureAlarmPermission,
  registerNotificationActions,
} from '../src/services/alarmScheduler.ts';
import { reconcileAlarmQueue } from '../src/data/repositories/alarmQueueRepo.ts';
import { appStorage } from '../src/data/storage/appStorage.ts';
import { onboardingRepo } from '../src/data/repositories/onboardingRepo.ts';
import { PERMISSION_ASKED_KEY } from '../src/features/onboarding/reminders.ts';
import { warmUpSounds } from '../src/features/sound/soundEngine.ts';
import { syncNativeAlarmSound } from '../src/services/nativeAlarm.ts';
import { syncAlarmFonts } from '../src/features/alarm/syncAlarmFonts.ts';
import { getAlarmSoundPreference } from '../src/data/repositories/alarmSoundRepo.ts';
import { UpdatePrompt } from '../src/features/update/index.ts';
import { AppToastHost } from '../src/components/ui/kawal/AppToast.tsx';
import { SplashGateContext } from '../src/features/splash/SplashGate.tsx';
import { SplashScreen as AnimatedSplash, SplashCover } from '../src/screens/splash/index.ts';
import { KAWAL_ALARM } from '../src/theme/tokens.ts';
import { useBlurOnKeyboardHide } from '../src/features/keyboard/useBlurOnKeyboardHide.ts';
import { skipsSplash, splashVariantFor, type SplashVariant } from '../src/domain/splashTimeline.ts';
import { finishFirstStory, isFirstStoryDue, subscribeFirstStory } from '../src/features/splash/firstStory.ts';

let splashAlreadyShown = false;

const OnboardingRedirect = React.memo(function OnboardingRedirect() {
  return <Redirect href="/onboarding" />;
});

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  );
}

function RootLayoutContent() {
  const { theme, look, preference } = useTheme();
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const motion = useMotion();
  useBlurOnKeyboardHide();
  const { status } = useOnboardingStatus();
  const fontsReady = useAppFonts();
  const splashVariant = useRef<SplashVariant | null>(null);
  const [splashDone, setSplashDone] = useState(splashAlreadyShown);
  const [appRevealed, setAppRevealed] = useState(splashAlreadyShown);
  // Cerita pembuka sesudah onboarding, digambar di atas Beranda.
  const storyDue = useSyncExternalStore(subscribeFirstStory, isFirstStoryDue);
  const [storyRevealed, setStoryRevealed] = useState(false);

  useEffect(() => {
    configureNotificationHandler();
    warmUpSounds();
    // Samakan nada di sisi Android dengan pilihan aplikasi, juga bila layar nada belum pernah dibuka.
    void syncNativeAlarmSound(getAlarmSoundPreference());
    return registerNotificationActions((route) => whenRouterReady(navigationRef, () => router.push(route as never)));
  }, [router, navigationRef]);

  useEffect(() => {
    void syncAlarmFonts(look.font);
  }, [look.font]);

  useEffect(() => {
    // Pengguna baru ditanya di langkah 7 onboarding; penjadwalan alarm juga meminta izin.
    if (!splashDone || !onboardingRepo.hasCompletedOnboarding()) return;
    if (!appStorage.getBoolean(PERMISSION_ASKED_KEY)) {
      appStorage.setBoolean(PERMISSION_ASKED_KEY, true);
      void ensureAlarmPermission();
    }
    reconcileAlarmQueue();
  }, [splashDone]);

  useAutoBackup(splashDone && status === 'done');
  useFlameKeeper(splashDone && status === 'done');
  // Sebelum layar pertama: centang dari widget harus sudah masuk.
  useWidgetSync(status === 'done', look, preference);

  useEffect(() => {
    if (status === 'loading' || !fontsReady) return;
    if (splashDone) {
      SplashScreen.hideAsync().catch(() => undefined);
      return;
    }
    const id = setTimeout(() => SplashScreen.hideAsync().catch(() => undefined), 1500);
    return () => clearTimeout(id);
  }, [status, fontsReady, splashDone]);

  if (splashVariant.current === null && status !== 'loading') {
    splashVariant.current = splashVariantFor(status === 'done', isFirstStoryDue());
    if (!splashDone && skipsSplash(splashVariant.current, getLinkingURL())) {
      splashAlreadyShown = true;
      setSplashDone(true);
    }
  }
  if (!splashDone && splashVariant.current !== null) splashAlreadyShown = true;

  if (status === 'loading' || !fontsReady || splashVariant.current === null) {
    return splashDone ? null : <SplashCover />;
  }

  // Latar bawaan navigasi terang; disamakan dengan tema supaya tidak berkedip saat layar bertransisi.
  const navBase = theme.isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...navBase,
    colors: { ...navBase.colors, background: theme.kawal.colors.bg, card: theme.kawal.colors.bg },
  };

  return (
    <SafeAreaProvider style={{ backgroundColor: theme.kawal.colors.bg }}>
      <SplashGateContext.Provider value={(splashDone || appRevealed) && (!storyDue || storyRevealed)}>
      
      <StatusBar
        style={splashDone || appRevealed ? (theme.isDark ? 'light' : 'dark') : 'light'}
        backgroundColor={splashDone || appRevealed ? theme.kawal.colors.bg : KAWAL_ALARM.screen.bg}
      />
      {status === 'pending' && <OnboardingRedirect />}
      <View style={{ flex: 1 }} onStartShouldSetResponderCapture={noteTouch}>
      <NavigationThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.kawal.colors.bg },
          // Mode performa rendah: layar langsung berganti tanpa geser.
          animation: motion.enabled ? 'slide_from_right' : 'none',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="profile/index" options={{ headerShown: false }} />
        <Stack.Screen name="profile/[field]" options={{ headerShown: false }} />
        <Stack.Screen name="avatar-frame" options={{ headerShown: false }} />
        <Stack.Screen name="settings/index" options={{ headerShown: false }} />
        <Stack.Screen name="settings/backup" options={{ headerShown: false }} />
        <Stack.Screen name="settings/appearance" options={{ headerShown: false }} />
        <Stack.Screen name="settings/widgets" options={{ headerShown: false }} />
        <Stack.Screen name="settings/language" options={{ headerShown: false }} />
        <Stack.Screen name="settings/sound" options={{ headerShown: false }} />
        <Stack.Screen name="settings/performance" options={{ headerShown: false }} />
        <Stack.Screen name="settings/notifications" options={{ headerShown: false }} />
        <Stack.Screen name="settings/alarm-sound" options={{ headerShown: false }} />
        <Stack.Screen name="settings/semester" options={{ headerShown: false }} />
        <Stack.Screen name="settings/semester-form" options={{ headerShown: false }} />
        <Stack.Screen name="settings/help" options={{ headerShown: false }} />
        <Stack.Screen name="settings/feedback" options={{ headerShown: false }} />
        <Stack.Screen name="settings/about" options={{ headerShown: false }} />
        <Stack.Screen name="settings/story" options={{
            headerShown: false,
            // Layar Tentang tetap tergambar di belakang, terlihat saat cerita ditarik keluar.
            presentation: 'transparentModal',
            animation: motion.enabled ? 'fade' : 'none',
            contentStyle: { backgroundColor: 'transparent' },
          }} />
        <Stack.Screen name="course/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="course-form" options={{ headerShown: false }} />
        <Stack.Screen name="task/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="schedule/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/list" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/note" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/link" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/form" options={{ headerShown: false }} />
        <Stack.Screen name="meeting/task" options={{ headerShown: false }} />
      </Stack>
      </NavigationThemeProvider>
      </View>
      
      <AppToastHost />
      <UpdatePrompt enabled={splashDone && status === 'done'} />
      
      {!splashDone && !appRevealed && <SplashCover />}
      {!splashDone && (
        <AnimatedSplash
          variant={splashVariant.current}
          onReveal={() => setAppRevealed(true)}
          onFinish={() => {
            if (splashVariant.current === 'story') finishFirstStory();
            setSplashDone(true);
          }}
        />
      )}
      {splashDone && storyDue && (
        <AnimatedSplash
          variant="story"
          onReveal={() => setStoryRevealed(true)}
          onFinish={() => {
            finishFirstStory();
            setStoryRevealed(false);
          }}
        />
      )}
      </SplashGateContext.Provider>
    </SafeAreaProvider>
  );
}
