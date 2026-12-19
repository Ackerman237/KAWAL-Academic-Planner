import React, { useEffect, useRef, useState } from 'react';
import { Stack, Redirect, SplashScreen, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/i18n/index.ts';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider.tsx';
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
import { UpdatePrompt } from '../src/features/update/index.ts';
import { SplashGateContext } from '../src/features/splash/SplashGate.tsx';
import { SplashScreen as AnimatedSplash, SplashCover } from '../src/screens/splash/index.ts';
import { SPLASH_COLORS } from '../src/screens/splash/splash.styles.ts';
import { splashVariantFor, type SplashVariant } from '../src/domain/splashTimeline.ts';

let splashAlreadyShown = false;

// Redirect dari expo-router mengalihkan ulang setiap kali dirender ulang. Dibungkus memo supaya
// perubahan state splash di layout ini tidak memasang ulang layar onboarding (kedip + animasi ulang).
const OnboardingRedirect = React.memo(function OnboardingRedirect() {
  return <Redirect href="/onboarding" />;
});

const PERMISSION_ASKED_KEY = 'permissions.notificationAsked';

// Tahan splash screen sampai status onboarding selesai dibaca
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  );
}

function RootLayoutContent() {
  const { theme } = useTheme();
  const router = useRouter();
  const { status } = useOnboardingStatus();
  const fontsReady = useAppFonts();
  const splashVariant = useRef<SplashVariant | null>(null);
  // Splash hanya sekali per proses JS: bila layout ini terpasang ulang (reload, error boundary,
  // pembuatan ulang navigasi), splash tidak diputar lagi.
  const [splashDone, setSplashDone] = useState(splashAlreadyShown);
  const [appRevealed, setAppRevealed] = useState(splashAlreadyShown);

  // Saat aplikasi dibuka: pasang handler notifikasi foreground dan sinkronkan ulang
  // alarm ke OS (jadwal bisa hilang setelah reboot atau data berubah).
  useEffect(() => {
    configureNotificationHandler();
    warmUpSounds();
    return registerNotificationActions((route) => router.push(route as never));
  }, [router]);

  // Dialog izin sistem menutupi layar dan menjeda animasi, jadi baru dimunculkan setelah
  // splash selesai (bukan di tengah animasi).
  useEffect(() => {
    if (!splashDone) return;
    // Pembukaan pertama: minta izin notifikasi (satu-satunya izin yang dipakai app).
    if (!appStorage.getBoolean(PERMISSION_ASKED_KEY)) {
      appStorage.setBoolean(PERMISSION_ASKED_KEY, true);
      void ensureAlarmPermission();
    }
    reconcileAlarmQueue();
  }, [splashDone]);

  // Splash bawaan dilepas oleh splash animasi setelah tergambar (lihat useHideNativeSplash).
  // Tanpa splash animasi (sudah pernah tayang), dilepas langsung; batas waktu menjaga bila
  // splash animasi tak kunjung tergambar.
  useEffect(() => {
    if (status === 'loading' || !fontsReady) return;
    if (splashDone) {
      SplashScreen.hideAsync().catch(() => undefined);
      return;
    }
    const id = setTimeout(() => SplashScreen.hideAsync().catch(() => undefined), 1500);
    return () => clearTimeout(id);
  }, [status, fontsReady, splashDone]);

  // Varian splash ditentukan sekali saat status pertama terbaca (onboarding yang selesai
  // di tengah sesi tidak boleh mengganti splash yang sedang tayang).
  if (splashVariant.current === null && status !== 'loading') {
    splashVariant.current = splashVariantFor(status === 'pending');
  }
  // Tandai sejak splash mulai tayang (bukan saat selesai), supaya pemasangan ulang di tengah
  // animasi tidak memutarnya dari awal lagi.
  if (!splashDone && splashVariant.current !== null) splashAlreadyShown = true;

  if (status === 'loading' || !fontsReady || splashVariant.current === null) {
    // ThemeProvider sudah menggambar latar tema (terang) sejak render pertama; selama menunggu
    // font dan status onboarding, tutup dengan layar gelap supaya tidak ada kedipan terang.
    return splashDone ? null : <SplashCover />;
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: theme.colors.paper }}>
      <SplashGateContext.Provider value={splashDone || appRevealed}>
      {/* Selama splash belum menyingkap beranda, status bar gelap (sama dengan splash), bukan krem. */}
      <StatusBar
        style={splashDone || appRevealed ? (theme.isDark ? 'light' : 'dark') : 'light'}
        backgroundColor={splashDone || appRevealed ? theme.colors.paper : SPLASH_COLORS.ink}
      />
      {status === 'pending' && <OnboardingRedirect />}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.paper },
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
        <Stack.Screen name="settings/alarm-sound" options={{ headerShown: false }} />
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
      {/* Setelah onboarding selesai dan splash habis; hanya aktif bila ada internet. */}
      <UpdatePrompt enabled={splashDone && status === 'done'} />
      {/* Penutup gelap polos: layar Stack (latar tema) tidak boleh terlihat sebelum lapisan splash
          animasi tergambar. Dilepas begitu splash mulai menyingkap beranda. */}
      {!splashDone && !appRevealed && <SplashCover />}
      {!splashDone && (
        <AnimatedSplash
          variant={splashVariant.current}
          onReveal={() => setAppRevealed(true)}
          onFinish={() => setSplashDone(true)}
        />
      )}
      </SplashGateContext.Provider>
    </SafeAreaProvider>
  );
}
