import React, { useEffect } from 'react';
import { Stack, Redirect, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/i18n/index.ts';
import { THEME } from '../src/theme/tokens.ts';
import { useOnboardingStatus } from '../src/hooks/useOnboardingStatus.ts';
import { useAppFonts } from '../src/hooks/useAppFonts.ts';

// Tahan splash screen sampai status onboarding selesai dibaca
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { status } = useOnboardingStatus();
  const fontsReady = useAppFonts();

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
