import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, File } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppKayo, AppKayoPeek } from '../../components/ui/kawal/AppKayo.tsx';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';
import { onboardingRepo } from '../../data/repositories/onboardingRepo.ts';
import { finishFirstStory } from '../../features/splash/firstStory.ts';
import { useOnboardingStatus } from '../../hooks/useOnboardingStatus.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Reveal } from '../onboarding/components/Reveal.tsx';
import { GoogleMark } from './components/GoogleMark.tsx';
import { useReturningUser } from './components/useReturningUser.tsx';
import { createStyles } from './returning.styles.ts';

/** "Selamat datang kembali": pengguna lama mengambil datanya sebelum onboarding. */
export default function ReturningScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, backup, hero, onboarding, returning } = useTheme().theme.kawal;
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const heroHeight = Math.max(returning.heroMin, Math.min(returning.heroMax, frame.height * returning.heroPart));
  const { t } = useTranslation();
  const router = useRouter();
  const { completeOnboarding } = useOnboardingStatus();

  const { busy, fromDrive, fromFile, views } = useReturningUser({
    onDone: () => {
      onboardingRepo.clearDraft();
      // Pengguna lama tidak perlu cerita pembuka lagi.
      finishFirstStory();
      completeOnboarding();
      // Onboarding di bawah layar ini ikut dibuang supaya tombol kembali tidak membukanya lagi.
      if (router.canDismiss()) router.dismissAll();
      router.replace('/(tabs)');
    },
    onNoSemester: () => router.back(),
  });

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <StatusBar style="light" backgroundColor={hero.bg} />
      <View style={[styles.header, { height: heroHeight }]}>
        {returning.pattern.map(({ x, y, tilt }) => (
          <View
            key={`${x}`}
            style={[
              styles.pattern,
              {
                left: x * frame.width,
                top: insets.top + y * (heroHeight - insets.top),
                transform: [{ rotate: `${tilt}deg` }],
              },
            ]}
          >
            <AppKayo width={returning.patternWidth} mood="happy" />
          </View>
        ))}
        <AppKayoPeek width={returning.kayoWidth} mood="happy" item="box" centered delay={onboarding.hero.kayoDelay} />
        <Pressable
          onPress={() => router.back()}
          style={[styles.back, { top: insets.top + onboarding.top }]}
          accessibilityRole="button"
          accessibilityLabel={t('actions.back')}
        >
          <ArrowLeft size={24} color={styles.backIcon.color} />
        </Pressable>
      </View>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Reveal order={0} style={styles.intro}>
          <Text style={styles.title} accessibilityRole="header">{t('onboarding.returningTitle')}</Text>
          <Text style={styles.subtitle}>{t('onboarding.returningMsg')}</Text>
        </Reveal>

        <Reveal order={1} style={styles.actions}>
          <AppButton
            title={t('onboarding.returningDrive')}
            variant="secondary"
            icon={<GoogleMark size={backup.buttonIcon} />}
            disabled={busy}
            onPress={fromDrive}
          />
          <AppButton
            title={t('onboarding.returningFile')}
            variant="secondary"
            icon={<File size={backup.buttonIcon} color={colors.text} />}
            disabled={busy}
            onPress={fromFile}
          />
          <Text style={styles.note}>{t('onboarding.returningNote')}</Text>
          <Pressable onPress={() => router.back()} style={styles.link} accessibilityRole="button">
            <Text style={styles.linkText}>{t('onboarding.returningFresh')}</Text>
          </Pressable>
        </Reveal>
      </FadeScrollView>
      {views}
    </SafeAreaView>
  );
}
