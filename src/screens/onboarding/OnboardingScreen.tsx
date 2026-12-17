import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import Animated from 'react-native-reanimated';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Calendar as CalendarIcon,
  CheckSquare,
  ArrowRight,
  BookOpen,
  Sparkles,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useOnboardingStatus } from '../../hooks/useOnboardingStatus.ts';
import { useEnterAnimations } from '../../hooks/useEnterAnimations.ts';
import { useSplashDone } from '../../features/splash/SplashGate.tsx';
import { createSemesterInDb } from '../../data/repositories/semestersRepo.ts';
import { styles } from './onboarding.styles.ts';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const { status, completeOnboarding } = useOnboardingStatus();
  const anim = useEnterAnimations();
  const splashDone = useSplashDone();
  const [step, setStep] = useState<number>(1);
  const [chosenSemester, setChosenSemester] = useState<number>(5);

  // Penanganan tombol Back Android:
  // - Pada langkah 1: keluar dari aplikasi
  // - Pada langkah berikutnya: mundur satu langkah
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        if (step > 1) {
          setStep((prev) => prev - 1);
          return true;
        }
        BackHandler.exitApp();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [step])
  );

  // Semua hook sudah dipanggil di atas; baru sesudahnya boleh keluar lebih awal.
  if (status === 'done') {
    return <Redirect href="/(tabs)" />;
  }

  // Selama splash animasi tayang, layar menunggu supaya animasi masuknya terlihat.
  if (!splashDone) {
    return <View style={styles.safeArea} />;
  }

  const finishOnboarding = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  const handleFinishOnboarding = () => {
    const now = Date.now();
    try {
      createSemesterInDb(
        {
          id: `sem-${chosenSemester}`,
          name: `Semester ${chosenSemester}`,
          startDate: '2026-09-01',
          endDate: '2027-01-31',
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
        true
      );
    } catch {
      // Jangan tandai onboarding selesai bila semester gagal tersimpan:
      // user harus tahu pilihannya belum masuk, dan boleh melanjutkan tanpa itu.
      showAlert({
        title: t('onboarding.saveFailedTitle'),
        message: t('onboarding.saveFailedMsg'),
        variant: 'danger',
        cancelLabel: t('onboarding.skip'),
        confirmLabel: t('onboarding.retry'),
        onConfirm: handleFinishOnboarding,
        onClose: finishOnboarding,
      });
      return;
    }
    finishOnboarding();
  };

  const handleNextStep = () => {
    if (step < 3) {
      setStep((prev) => prev + 1);
    } else {
      handleFinishOnboarding();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={anim.rise(0)} style={styles.cardWrap}>
          <View style={styles.cardShadowLayer} />
          <View style={styles.mainCard}>
            {/* Top Step Badge & Academic Year Meta */}
            <Animated.View entering={anim.rise(1)} style={styles.topMetaRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepBadgeDot} />
                <Text style={styles.stepBadgeText}>
                  {t('onboarding.stepOf', { step })}
                </Text>
              </View>
              <View style={styles.semesterBadge}>
                <Text style={styles.semesterBadgeText}>{t('onboarding.term')}</Text>
              </View>
            </Animated.View>

            {/* Bauhaus Geometric Composition Focal Point */}
            <View style={styles.bauhausFrame}>
              <View style={styles.bauhausCanvas}>
                <Animated.View entering={anim.pop(150)} style={styles.shapeYellowCircle} />
                <Animated.View entering={anim.pop(260)} style={styles.shapePeriwinkleSquare} />
                <Animated.View entering={anim.pop(370)} style={styles.shapeCoralHalfCircle} />
              </View>
            </View>

            {/* key = langkah: tiap pindah langkah, isinya masuk berurutan lagi */}
            <Animated.View key={step}>
              {step === 1 && (
                <>
                  <Animated.View entering={anim.rise(0)} style={styles.headingBlock}>
                    <Text style={styles.headingTitle}>{t('onboarding.s1Title')}</Text>
                    <Text style={styles.headingSubtitle}>{t('onboarding.s1Sub')}</Text>
                  </Animated.View>

                  {/* Grid Pemilihan Semester 1-8 */}
                  <View style={styles.semesterGrid}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem, index) => {
                      const isSelected = chosenSemester === sem;
                      return (
                        <Animated.View
                          key={sem}
                          entering={anim.pop(120 + index * 40)}
                          style={styles.semesterItemSlot}
                        >
                          <Pressable
                            style={[
                              styles.semesterItemBtn,
                              styles.semesterItemBtnFill,
                              isSelected && styles.semesterItemBtnActive,
                            ]}
                            onPress={() => setChosenSemester(sem)}
                            accessibilityRole="button"
                            accessibilityLabel={t('onboarding.pickSemesterA11y', { n: sem })}
                          >
                            <Text
                              style={[
                                styles.semesterItemText,
                                isSelected && styles.semesterItemTextActive,
                              ]}
                            >
                              {t('onboarding.semShort', { n: sem })}
                            </Text>
                          </Pressable>
                        </Animated.View>
                      );
                    })}
                  </View>
                  <Animated.Text entering={anim.rise(2, 300)} style={styles.semesterHintText}>
                    {t('onboarding.chosenHint', { n: chosenSemester })}
                  </Animated.Text>

                  {/* Feature Quick-Preview Cards */}
                  <View style={styles.featureCardsList}>
                    <Animated.View entering={anim.rise(3, 300)} style={styles.featureCard}>
                      <Animated.View entering={anim.pop(600)} style={styles.featureIconBoxBlue}>
                        <CalendarIcon size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                      </Animated.View>
                      <View style={styles.featureTextCol}>
                        <View style={styles.featureHeaderLine}>
                          <Text style={styles.featureTitle}>{t('onboarding.f1Title')}</Text>
                          <View style={styles.featureCategoryBadgeBlue}>
                            <Text style={styles.featureCategoryText}>{t('onboarding.f1Badge')}</Text>
                          </View>
                        </View>
                        <Text style={styles.featureDesc}>{t('onboarding.f1Desc')}</Text>
                      </View>
                    </Animated.View>

                    <Animated.View entering={anim.rise(4, 300)} style={styles.featureCard}>
                      <Animated.View entering={anim.pop(700)} style={styles.featureIconBoxPink}>
                        <CheckSquare size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                      </Animated.View>
                      <View style={styles.featureTextCol}>
                        <View style={styles.featureHeaderLine}>
                          <Text style={styles.featureTitle}>{t('onboarding.f2Title')}</Text>
                          <View style={styles.featureCategoryBadgePink}>
                            <Text style={styles.featureCategoryText}>{t('onboarding.f2Badge')}</Text>
                          </View>
                        </View>
                        <Text style={styles.featureDesc}>{t('onboarding.f2Desc')}</Text>
                      </View>
                    </Animated.View>
                  </View>
                </>
              )}

              {step === 2 && (
                <>
                  <Animated.View entering={anim.rise(0)} style={styles.headingBlock}>
                    <Text style={styles.headingTitle}>{t('onboarding.s2Title')}</Text>
                    <Text style={styles.headingSubtitle}>{t('onboarding.s2Sub')}</Text>
                  </Animated.View>

                  <View style={styles.featureCardsList}>
                    <Animated.View entering={anim.rise(1)} style={styles.featureCard}>
                      <Animated.View entering={anim.pop(300)} style={styles.featureIconBoxBlue}>
                        <BookOpen size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                      </Animated.View>
                      <View style={styles.featureTextCol}>
                        <View style={styles.featureHeaderLine}>
                          <Text style={styles.featureTitle}>{t('onboarding.f3Title')}</Text>
                          <View style={styles.featureCategoryBadgeBlue}>
                            <Text style={styles.featureCategoryText}>{t('onboarding.f3Badge')}</Text>
                          </View>
                        </View>
                        <Text style={styles.featureDesc}>{t('onboarding.f3Desc')}</Text>
                      </View>
                    </Animated.View>

                    <Animated.View entering={anim.rise(2)} style={styles.featureCard}>
                      <Animated.View entering={anim.pop(400)} style={styles.featureIconBoxPink}>
                        <Sparkles size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                      </Animated.View>
                      <View style={styles.featureTextCol}>
                        <View style={styles.featureHeaderLine}>
                          <Text style={styles.featureTitle}>{t('onboarding.f4Title')}</Text>
                          <View style={styles.featureCategoryBadgePink}>
                            <Text style={styles.featureCategoryText}>{t('onboarding.f4Badge')}</Text>
                          </View>
                        </View>
                        <Text style={styles.featureDesc}>{t('onboarding.f4Desc')}</Text>
                      </View>
                    </Animated.View>
                  </View>
                </>
              )}

              {step === 3 && (
                <>
                  <Animated.View entering={anim.rise(0)} style={styles.headingBlock}>
                    <Text style={styles.headingTitle}>{t('onboarding.s3Title')}</Text>
                    <Text style={styles.headingSubtitle}>{t('onboarding.s3Sub')}</Text>
                  </Animated.View>

                  <View style={styles.featureCardsList}>
                    <Animated.View entering={anim.rise(1)} style={styles.featureCard}>
                      <Animated.View entering={anim.pop(300)} style={styles.featureIconBoxBlue}>
                        <CalendarIcon size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                      </Animated.View>
                      <View style={styles.featureTextCol}>
                        <Text style={styles.featureTitle}>{t('onboarding.summaryTitle')}</Text>
                        <Text style={styles.featureDesc}>{t('onboarding.summaryDesc')}</Text>
                      </View>
                    </Animated.View>
                  </View>
                </>
              )}
            </Animated.View>

            {/* Action Buttons */}
            <Animated.View entering={anim.rise(5, 200)} style={styles.actionContainer}>
              <View style={styles.cardWrap}>
                <View style={styles.primaryButtonShadowLayer} />
                <Pressable
                  style={styles.primaryButton}
                  onPress={handleNextStep}
                  accessibilityLabel={step === 3 ? t('onboarding.startA11y') : t('onboarding.nextA11y')}
                >
                  <Text style={styles.primaryButtonText}>
                    {step === 1 ? t('onboarding.setSemester') : step === 2 ? t('onboarding.next') : t('onboarding.start')}
                  </Text>
                  <View style={styles.primaryButtonIconCircle}>
                    <ArrowRight size={18} color={THEME.colors.primary} strokeWidth={2.5} />
                  </View>
                </Pressable>
              </View>

              <Pressable
                style={styles.skipButton}
                onPress={handleFinishOnboarding}
                accessibilityLabel={t('onboarding.skipA11y')}
              >
                <Text style={styles.skipButtonText}>
                  {step === 3 ? t('onboarding.done') : t('onboarding.skipStep')}
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </Animated.View>
      </ScrollView>
      {alertElement}
    </SafeAreaView>
  );
}
