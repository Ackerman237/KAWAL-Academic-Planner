import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { AppNote } from '../../../components/ui/kawal/AppNote.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { ThemePreference } from '../../../domain/theme.ts';
import { FontPicker } from './components/FontPicker.tsx';
import { NavPicker } from './components/NavPicker.tsx';
import { PalettePicker } from './components/PalettePicker.tsx';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from './appearance.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

const MODES: ThemePreference[] = ['LIGHT', 'DARK', 'SYSTEM'];

export default function AppearanceScreen() {
  const styles = useThemedStyles(createStyles);
  const { preference, setPreference } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.appearance')} onBack={() => router.back()} backLabel={t('settings.back')} />
        <Text style={styles.label}>{t('theme.modeTitle')}</Text>
        <View style={styles.modes}>
          {MODES.map((mode) => (
            <AppChip
              key={mode}
              label={t(`theme.modes.${mode}`)}
              selected={preference === mode}
              onPress={() => setPreference(mode)}
              size="md"
              fill
              style={styles.mode}
              labelStyle={preference === mode ? undefined : styles.modeIdle}
            />
          ))}
        </View>
        <PalettePicker />
        <AppNote text={t('look.paletteNote')} />
        <FontPicker />
        <NavPicker />
      </FadeScrollView>
      <ScreenTips screen="appearance" />
    </SafeAreaView>
  );
}
