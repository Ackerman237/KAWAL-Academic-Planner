import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppKayoPeek } from '../../components/ui/kawal/AppKayo.tsx';
import { Wordmark } from '../splash/components/Wordmark.tsx';
import { OnboardingHero } from './components/OnboardingHero.tsx';
import { Reveal } from './components/Reveal.tsx';
import { StepIn } from './components/StepIn.tsx';
import { useHeroBox } from './heroBox.ts';
import { AppDateSheet } from '../../components/ui/kawal/AppDateSheet.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useOnboardingStatus } from '../../hooks/useOnboardingStatus.ts';
import { onboardingRepo } from '../../data/repositories/onboardingRepo.ts';
import { getProfile, saveProfile } from '../../data/repositories/profileRepo.ts';
import { createSemesterInDb } from '../../data/repositories/semestersRepo.ts';
import { choosePhoto, removePhoto, type PhotoSource } from '../../features/profile/photo.ts';
import { activateReminders, markRemindersAsked } from '../../features/onboarding/reminders.ts';
import { isNotificationPermissionGranted } from '../../services/alarmScheduler.ts';
import { showToast } from '../../features/feedback/toast.ts';
import { requestFirstStory } from '../../features/splash/firstStory.ts';
import { useSplashDone } from '../../features/splash/SplashGate.tsx';
import { useMotion } from '../../features/device/useMotion.ts';
import type { KayoLook } from '../../theme/kayoArt.ts';
import { TOTAL_STEPS, draftStage, suggestPeriod, type OnboardingDraft } from '../../domain/onboarding.ts';
import { profileInitial, type Profile } from '../../domain/profile.ts';
import { validateSemesterPeriod } from '../../domain/validation.ts';
import { formatDateRangeMedium, localTodayStr } from '../../domain/time.ts';
import { PhotoSheet } from '../profile/components/PhotoSheet.tsx';
import { GradeStep, KindStep } from './components/LevelSteps.tsx';
import { NameStep, PhotoStep, SchoolStep } from './components/ProfileSteps.tsx';
import { PeriodStep, ReminderStep, SummaryStep } from './components/FinishSteps.tsx';
import { createStyles } from './onboarding.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

const SKIPPABLE = [4, 5, 6, 7];

/** Ekspresi dan benda Kayo di sebelah judul, langkah 2 sampai 8. */
const KAYO_STEPS: Record<number, KayoLook> = {
  2: { mood: 'thinking', item: 'books', lookX: -0.5, lookY: -0.2 },
  3: { mood: 'eager', item: 'pencil' },
  4: { mood: 'happy', item: 'school' },
  5: { mood: 'calm', item: 'calendar', lookX: 0.7, lookY: 0.4 },
  6: { mood: 'happy', item: 'camera' },
  7: { mood: 'surprised', item: 'bell' },
  8: { mood: 'happy', item: 'flag', tilt: -4 },
};
/** Saat tepi hijau pembuka berhenti, sejak app mulai terlihat. */
const HERO_LANDS_MS = 620;

/** Onboarding delapan langkah (22:6317 sampai 22:6590). */
export default function OnboardingScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, hero, onboarding } = theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const heroBox = useHeroBox();
  const motion = useMotion();
  const revealed = useSplashDone();
  const { status, completeOnboarding } = useOnboardingStatus();
  const [draft, setDraft] = useState(onboardingRepo.getDraft);
  const [profile, setProfile] = useState(getProfile);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [periodError, setPeriodError] = useState<string>();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [reminders, setReminders] = useState(false);

  const { step } = draft;
  const kayoWidth = Math.min(onboarding.kayo.width, frame.width * onboarding.kayo.part);
  const first = step === 1;
  // Kepala hijau tetap digambar sampai selesai menciut; selama itu judul kecilnya disembunyikan.
  const [heroOpen, setHeroOpen] = useState(first);
  const folding = heroOpen !== first;
  const walk = useRef({ step, from: 0 });
  if (walk.current.step !== step) walk.current = { step, from: step > walk.current.step ? 1 : -1 };
  const { from } = walk.current;

  // Tepi hijau pembuka yang berhenti ikut mendorong isi layar.
  const [nudge] = useState(() => new Animated.Value(0));
  const startedHidden = useRef(!revealed);
  useEffect(() => {
    if (!revealed || !startedHidden.current || !motion.enabled) return undefined;
    startedHidden.current = false;
    const push = Animated.sequence([
      Animated.delay(HERO_LANDS_MS),
      Animated.timing(nudge, { toValue: onboarding.hero.nudge, duration: 80, useNativeDriver: true }),
      Animated.spring(nudge, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]);
    push.start();
    return () => push.stop();
  }, [revealed, motion.enabled, nudge, onboarding.hero.nudge]);
  const school = draft.kind === 'school';
  const context = school ? 'school' : undefined;
  const stage = draftStage(draft) ?? 'college';
  const today = localTodayStr(Date.now());
  const suggested = suggestPeriod(stage, today);
  const period = { startDate: draft.startDate ?? suggested.startDate, endDate: draft.endDate ?? suggested.endDate };
  const semesterName = t('onboarding.semesterName', { number: draft.grade, context });

  const update = (patch: Partial<OnboardingDraft>) => {
    const next = { ...draft, ...patch };
    onboardingRepo.saveDraft(next);
    setDraft(next);
    setPeriodError(undefined);
  };
  const editProfile = (patch: Partial<Profile>) => setProfile(saveProfile(patch));
  const goTo = (target: number) => update({ step: target });

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        const current = onboardingRepo.getDraft();
        if (current.step === 1) BackHandler.exitApp();
        else {
          const next = { ...current, step: current.step - 1 };
          onboardingRepo.saveDraft(next);
          setDraft(next);
        }
        return true;
      });
      setProfile(getProfile());
      // Status pengingat bisa berubah di layar izin Android.
      isNotificationPermissionGranted().then(setReminders);
      return () => subscription.remove();
    }, [])
  );

  if (status === 'done') return <Redirect href="/(tabs)" />;

  const finish = () => {
    const now = Date.now();
    try {
      createSemesterInDb(
        { id: `sem-${now.toString(36)}`, name: semesterName, ...period, isActive: true, createdAt: now, updatedAt: now },
        true
      );
    } catch {
      showToast(t('onboarding.saveFailed'), 'alert');
      return;
    }
    onboardingRepo.clearDraft();
    // Cerita pembuka naik dulu, baru Beranda dipasang di belakangnya.
    requestFirstStory();
    completeOnboarding();
    router.replace('/(tabs)');
  };

  const next = () => {
    if (step === 2) editProfile({ stage, semester: draft.grade });
    if (step === 3) editProfile({ nickname: profile.nickname.trim() });
    if (step === 4) {
      editProfile({ campus: profile.campus.trim(), major: profile.major.trim(), studentId: profile.studentId.trim() });
    }
    if (step === 5) {
      const result = validateSemesterPeriod(period.startDate, period.endDate);
      if (!result.isValid) {
        setPeriodError(result.error ?? t('semesterPage.invalidPeriod'));
        return;
      }
    }
    if (step === TOTAL_STEPS) finish();
    else goTo(step + 1);
  };

  const skip = () => {
    // "Nanti saja" berarti jangan ditanya lagi sesudah splash berikutnya.
    if (step === 7) markRemindersAsked();
    // Periode yang dilewati memakai usulan bawaan.
    if (step === 5) update({ step: 6, startDate: undefined, endDate: undefined });
    else goTo(step + 1);
  };

  const choose = async (source: PhotoSource) => {
    setPhotoOpen(false);
    try {
      if ((await choosePhoto(source)) === 'denied') showToast(t('profile.cameraDenied'), 'alert');
    } catch {
      showToast(t('profile.photoFailed'), 'alert');
    }
    setProfile(getProfile());
  };

  const clearPhoto = async () => {
    setPhotoOpen(false);
    await removePhoto();
    setProfile(getProfile());
  };

  const allowReminders = async () => {
    setReminders(await activateReminders());
    goTo(8);
  };

  const ready =
    step === 1
      ? draft.kind !== null
      : step === 2
        ? draftStage(draft) !== null && draft.grade !== null
        : step === 3
          ? profile.nickname.trim() !== ''
          : step === 4
            ? [profile.campus, profile.major, profile.studentId].some((value) => value.trim() !== '')
            : true;

  const heading: Record<number, [string, string]> = {
    1: ['kindTitle', 'kindSub'],
    2: school ? ['gradeTitle', 'gradeSub'] : ['semesterTitle', 'semesterSub'],
    3: ['nameTitle', 'nameSub'],
    4: school ? ['schoolTitle', 'optionalSub'] : ['campusTitle', 'optionalSub'],
    5: ['periodTitle', 'periodSub'],
    6: ['photoTitle', 'photoSub'],
    7: ['reminderTitle', 'reminderSub'],
    8: ['doneTitle', 'doneSub'],
  };

  const content = () => {
    switch (step) {
      case 1:
        return <KindStep draft={draft} onChange={update} />;
      case 2:
        return <GradeStep draft={draft} onChange={update} />;
      case 3:
        return <NameStep profile={profile} onChange={editProfile} />;
      case 4:
        return <SchoolStep profile={profile} onChange={editProfile} />;
      case 5:
        return <PeriodStep name={semesterName} period={period} error={periodError} onPick={setPicking} />;
      case 6:
        return (
          <PhotoStep
            profile={profile}
            onBadge={() => setPhotoOpen(true)}
            onGallery={() => choose('gallery')}
            onInitial={async () => {
              await clearPhoto();
              goTo(7);
            }}
          />
        );
      case 7:
        return <ReminderStep school={school} />;
      default:
        return (
          <SummaryStep
            rows={[
              {
                label: t('onboarding.you'),
                value: school ? `${t('onboarding.school')} · ${stage.toUpperCase()}` : t('onboarding.college'),
              },
              {
                label: t('onboarding.periodLabel', { context }),
                value: `${semesterName} (${formatDateRangeMedium(period.startDate, period.endDate)})`,
              },
              { label: t('onboarding.reminder'), value: t(reminders ? 'onboarding.on' : 'onboarding.off') },
              {
                label: t('onboarding.photo'),
                value: profile.photoUri
                  ? t('profile.photoSet')
                  : t('onboarding.initial', { letter: profileInitial(profile) }),
              },
            ]}
          />
        );
    }
  };

  const [titleKey, subtitleKey] = heading[step] as [string, string];
  const primaryLabel =
    step === 5 ? 'usePeriod' : step === 7 ? 'activate' : 'next';

  // Berubah saat pengguna memilih atau mulai mengisi; Kayo ikut melompat.
  const cheer = [
    draft.school, draft.grade, draft.startDate, draft.endDate, profile.photoUri,
    profile.nickname.trim() !== '', profile.campus.trim() !== '', profile.major.trim() !== '',
  ].join('|');

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {revealed && (
        <StatusBar
          style={first || theme.isDark ? 'light' : 'dark'}
          backgroundColor={first ? hero.bg : colors.bg}
        />
      )}
      {first && <View style={{ height: heroBox.height - insets.top }} />}
      <FadeScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!first && <View style={styles.topRow}>
          <View style={[styles.wordmark, folding && styles.hidden]} pointerEvents="none">
            <Wordmark width={onboarding.wordmarkWidth} color={colors.primary} />
          </View>
          <Pressable
            onPress={() => goTo(step - 1)}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel={t('actions.back')}
          >
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          {SKIPPABLE.includes(step) && (
            <Pressable onPress={skip} style={styles.skip} accessibilityRole="button">
              <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
            </Pressable>
          )}
        </View>}
        <Animated.View style={{ transform: [{ translateY: nudge }] }}>
        <Reveal order={0} style={[styles.progress, first && styles.firstProgress]}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <View key={i} style={[styles.segment, i < step && styles.segmentDone]} />
          ))}
        </Reveal>
        <Reveal order={1}>
          <StepIn key={step} from={from}>
            <View style={!first && { paddingRight: kayoWidth * onboarding.kayo.room }}>
              <Text style={styles.stepLabel}>{t('onboarding.stepOf', { step, total: TOTAL_STEPS })}</Text>
              <Text style={styles.title} accessibilityRole="header">
                {t(`onboarding.${titleKey}`, { name: profile.nickname.trim() })}
              </Text>
              <Text style={styles.subtitle}>{t(`onboarding.${subtitleKey}`)}</Text>
            </View>
          </StepIn>
          {!first && (
            <AppKayoPeek
              {...KAYO_STEPS[step]}
              width={kayoWidth}
              visible={revealed}
              delay={onboarding.hero.kayoDelay}
              cheer={cheer}
              style={styles.kayo}
            />
          )}
        </Reveal>
        <Reveal order={2} style={styles.body}>
          <StepIn key={step} from={from}>{content()}</StepIn>
        </Reveal>
        </Animated.View>

        <View style={styles.spacer} />
        <Reveal order={3}>
          <AppButton
            title={t(`onboarding.${primaryLabel}`)}
            onPress={step === 7 ? allowReminders : next}
            disabled={!ready}
            style={[styles.button, !ready && styles.buttonOff]}
            labelStyle={[styles.buttonText, !ready && styles.buttonOffText]}
          />
        </Reveal>
        {step === 1 && (
          <Pressable onPress={() => router.push('/onboarding/returning')} style={styles.link} accessibilityRole="button">
            <Text style={styles.linkText}>{t('onboarding.returning')}</Text>
          </Pressable>
        )}
        {step === 7 && (
          <Pressable onPress={skip} style={styles.link} accessibilityRole="button">
            <Text style={styles.linkText}>{t('onboarding.later')}</Text>
          </Pressable>
        )}
      </FadeScrollView>
      {(first || folding) && <OnboardingHero open={first} settled={heroOpen} kind={draft.kind} onSettled={setHeroOpen} />}

      <AppDateSheet
        visible={picking !== null}
        value={picking === 'end' ? period.endDate : period.startDate}
        onChange={(value) => picking && update(picking === 'start' ? { startDate: value } : { endDate: value })}
        onClose={() => setPicking(null)}
      />
      <PhotoSheet
        visible={photoOpen}
        hasPhoto={profile.photoUri !== ''}
        onClose={() => setPhotoOpen(false)}
        onChoose={choose}
        onRemove={clearPhoto}
      />
    </SafeAreaView>
  );
}
