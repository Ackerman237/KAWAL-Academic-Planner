import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  BackHandler,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, Redirect } from 'expo-router';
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
import { createSemesterInDb } from '../../data/repositories/semestersRepo.ts';
import { styles } from './onboarding.styles.ts';

export default function OnboardingScreen() {
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const { status, completeOnboarding } = useOnboardingStatus();
  const [step, setStep] = useState<number>(1);
  const [chosenSemester, setChosenSemester] = useState<number>(5);

  // Jika status sudah done, redirect langsung ke tabs
  if (status === 'done') {
    return <Redirect href="/(tabs)" />;
  }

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
        title: 'Gagal Menyimpan Semester',
        message:
          'Semester pilihanmu belum tersimpan. Kamu bisa mencoba lagi atau melanjutkan dan mengaturnya nanti di menu Mata Kuliah.',
        variant: 'danger',
        cancelLabel: 'Lewati',
        confirmLabel: 'Coba Lagi',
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
        <View style={{ position: 'relative' }}>
          <View style={styles.cardShadowLayer} />
          <View style={styles.mainCard}>
            {/* Top Step Badge & Academic Year Meta */}
            <View style={styles.topMetaRow}>
              <View style={styles.stepBadge}>
                <View style={styles.stepBadgeDot} />
                <Text style={styles.stepBadgeText}>
                  LANGKAH {step} DARI 3
                </Text>
              </View>
              <View style={styles.semesterBadge}>
                <Text style={styles.semesterBadgeText}>Ganjil 2026/2027</Text>
              </View>
            </View>

            {/* Bauhaus Geometric Composition Focal Point */}
            <View style={styles.bauhausFrame}>
              <View style={styles.bauhausCanvas}>
                <View style={styles.shapeYellowCircle} />
                <View style={styles.shapePeriwinkleSquare} />
                <View style={styles.shapeCoralHalfCircle} />
              </View>
            </View>

            {/* Step-Specific Content */}
            {step === 1 && (
              <>
                <View style={styles.headingBlock}>
                  <Text style={styles.headingTitle}>Mulai dari semester ini</Text>
                  <Text style={styles.headingSubtitle}>
                    Pilih semester yang sedang kamu jalani saat ini. Data kuliah dan jadwal akan otomatis dikelompokkan di semester ini.
                  </Text>
                </View>

                {/* Grid Pemilihan Semester 1-8 */}
                <View style={styles.semesterGrid}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
                    const isSelected = chosenSemester === sem;
                    return (
                      <Pressable
                        key={sem}
                        style={[
                          styles.semesterItemBtn,
                          isSelected && styles.semesterItemBtnActive,
                        ]}
                        onPress={() => setChosenSemester(sem)}
                        accessibilityRole="button"
                        accessibilityLabel={`Pilih Semester ${sem}`}
                      >
                        <Text
                          style={[
                            styles.semesterItemText,
                            isSelected && styles.semesterItemTextActive,
                          ]}
                        >
                          Sem {sem}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.semesterHintText}>
                  Terpilih: Semester {chosenSemester} (dapat diubah kapan saja di menu Mata Kuliah).
                </Text>

                {/* Feature Quick-Preview Cards */}
                <View style={styles.featureCardsList}>
                  <View style={styles.featureCard}>
                    <View style={styles.featureIconBoxBlue}>
                      <CalendarIcon size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                    </View>
                    <View style={styles.featureTextCol}>
                      <View style={styles.featureHeaderLine}>
                        <Text style={styles.featureTitle}>Atur Jadwal Kuliah</Text>
                        <View style={styles.featureCategoryBadgeBlue}>
                          <Text style={styles.featureCategoryText}>KULIAH</Text>
                        </View>
                      </View>
                      <Text style={styles.featureDesc}>
                        Sinkronisasi jam perkuliahan dan ruang kelas mingguan
                      </Text>
                    </View>
                  </View>

                  <View style={styles.featureCard}>
                    <View style={styles.featureIconBoxPink}>
                      <CheckSquare size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                    </View>
                    <View style={styles.featureTextCol}>
                      <View style={styles.featureHeaderLine}>
                        <Text style={styles.featureTitle}>Pantau Tugas & Deadline</Text>
                        <View style={styles.featureCategoryBadgePink}>
                          <Text style={styles.featureCategoryText}>MENDESAK</Text>
                        </View>
                      </View>
                      <Text style={styles.featureDesc}>
                        Rekap tugas, kuis, dan ujian dengan hitung mundur
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {step === 2 && (
              <>
                <View style={styles.headingBlock}>
                  <Text style={styles.headingTitle}>Deteksi Bentrok Cerdas</Text>
                  <Text style={styles.headingSubtitle}>
                    Tidak ada lagi jadwal tabrakan. Aplikasi otomatis memberi peringatan
                    saat ada jam perkuliahan atau tugas yang saling tumpang tindih.
                  </Text>
                </View>

                <View style={styles.featureCardsList}>
                  <View style={styles.featureCard}>
                    <View style={styles.featureIconBoxBlue}>
                      <BookOpen size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                    </View>
                    <View style={styles.featureTextCol}>
                      <View style={styles.featureHeaderLine}>
                        <Text style={styles.featureTitle}>Daftar Mata Kuliah</Text>
                        <View style={styles.featureCategoryBadgeBlue}>
                          <Text style={styles.featureCategoryText}>24 SKS</Text>
                        </View>
                      </View>
                      <Text style={styles.featureDesc}>
                        Kelola SKS, dosen pengampu, dan ruang kuliah terpusat
                      </Text>
                    </View>
                  </View>

                  <View style={styles.featureCard}>
                    <View style={styles.featureIconBoxPink}>
                      <Sparkles size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                    </View>
                    <View style={styles.featureTextCol}>
                      <View style={styles.featureHeaderLine}>
                        <Text style={styles.featureTitle}>Offline-First</Text>
                        <View style={styles.featureCategoryBadgePink}>
                          <Text style={styles.featureCategoryText}>LOKAL</Text>
                        </View>
                      </View>
                      <Text style={styles.featureDesc}>
                        Bisa diakses tanpa koneksi internet, dengan backup Google Drive
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {step === 3 && (
              <>
                <View style={styles.headingBlock}>
                  <Text style={styles.headingTitle}>Semua Siap Digunakan!</Text>
                  <Text style={styles.headingSubtitle}>
                    Data semester awalmu telah disiapkan. Kamu bisa mulai menjelajahi
                    agenda perkuliahan di beranda.
                  </Text>
                </View>

                <View style={styles.featureCardsList}>
                  <View style={styles.featureCard}>
                    <View style={styles.featureIconBoxBlue}>
                      <CalendarIcon size={20} color={THEME.colors.ink} strokeWidth={2.2} />
                    </View>
                    <View style={styles.featureTextCol}>
                      <Text style={styles.featureTitle}>Semester Ganjil 2026/2027</Text>
                      <Text style={styles.featureDesc}>
                        Semester 5 · 7 Mata Kuliah Aktif
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {/* Action Buttons */}
            <View style={styles.actionContainer}>
              <View style={{ position: 'relative' }}>
                <View style={styles.primaryButtonShadowLayer} />
                <Pressable
                  style={styles.primaryButton}
                  onPress={handleNextStep}
                  accessibilityLabel={step === 3 ? 'Mulai sekarang' : 'Lanjut'}
                >
                  <Text style={styles.primaryButtonText}>
                    {step === 1 ? 'Atur semester' : step === 2 ? 'Lanjut' : 'Mulai sekarang'}
                  </Text>
                  <View style={styles.primaryButtonIconCircle}>
                    <ArrowRight size={18} color={THEME.colors.primary} strokeWidth={2.5} />
                  </View>
                </Pressable>
              </View>

              <Pressable
                style={styles.skipButton}
                onPress={handleFinishOnboarding}
                accessibilityLabel="Lewati langkah ini"
              >
                <Text style={styles.skipButtonText}>
                  {step === 3 ? 'Selesai' : 'Lewati langkah ini'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
      {alertElement}
    </SafeAreaView>
  );
}
