import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View, Text, Animated, TouchableWithoutFeedback, Easing, StyleSheet, DeviceEventEmitter, useWindowDimensions, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import {
  Home,
  Calendar as CalendarIcon,
  CheckSquare,
  BookOpen,
  Plus,
  FlaskConical,
  ChevronRight,
  X,
  User,
  Lock,
} from 'lucide-react-native';
import { useMotion } from '../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { KawalCoachmark } from '../../components/ui/KawalCoachmark.tsx';
import { useAppTutorial } from '../../hooks/useAppTutorial.ts';
import { TUTORIAL_STEPS, getTargetGeometry, isTapStep, type TutorialTargetId } from '../../domain/tutorial.ts';
import {
  measureTutorialTarget,
  registerTutorialTarget,
  useTutorialTarget,
  type TargetRect,
} from '../../features/tutorial/tutorialTargets.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { createStyles } from './tabs.styles.ts';

/**
 * Tombol Tengah FAB Bulat (+) yang Berputar Bersamaan dengan Animasi Popover Card
 * Menggunakan Native UI Driver (60 FPS) dengan teknik Dual-Layer Coral Opacity Fade.
 */
function FabCenterButton({
  menuAnim,
  onPress,
  fabSize,
  plusSize,
}: {
  menuAnim: Animated.Value;
  onPress: () => void;
  fabSize: number;
  plusSize: number;
}) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const fabRef = useTutorialTarget<View>('fab');
  // Rotasi 0deg -> 45deg di Native Driver
  const spin = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  // Efek tekan neo-brutalist: tombol "masuk" ke bayangannya (bayangan runtuh)
  const [pressed, setPressed] = useState(false);
  const pressShift = pressed ? THEME.fab.shadowOffset : 0;

  return (
    <View style={[styles.fabContainer, { top: 0, width: fabSize, height: fabSize }]}>
      <View style={[styles.fabShadow, { width: fabSize, height: fabSize }]} />
      <View
        ref={fabRef}
        collapsable={false}
        style={[
          styles.fabButton,
          {
            width: fabSize,
            height: fabSize,
            transform: [{ translateX: pressShift }, { translateY: pressShift }],
          },
        ]}
      >
        {/* Layer Coral Beranimasi Opacity di Native Driver */}
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            styles.fabCoralLayer,
            { opacity: menuAnim },
          ]}
        />
        <Pressable
          onPress={onPress}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
          accessibilityRole="button"
          accessibilityLabel={t('tabs.addMenuLabel')}
        >
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Plus size={plusSize} color={THEME.colors.onPrimary} strokeWidth={3} />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

/** testID tombol tab -> sasaran tutorial. Dipakai agar posisi tab DIUKUR, bukan diperkirakan. */
const TAB_BUTTON_TARGETS: Record<string, TutorialTargetId> = {
  index: 'tab-home',
  calendar: 'tab-agenda',
  tasks: 'tab-tasks',
  courses: 'tab-courses',
};

const SCROLL_TOP_EVENTS: Record<string, string> = {
  index: 'scrollToTop_home',
  calendar: 'scrollToTop_calendar',
  tasks: 'scrollToTop_tasks',
  courses: 'scrollToTop_courses',
};

function CurvedTabItem({
  routeName,
  label,
  focused,
  iconSize,
  labelSize,
  onPress,
}: {
  routeName: string;
  label: string;
  focused: boolean;
  iconSize: number;
  labelSize: number;
  onPress: () => void;
}) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const motion = useMotion();
  const ref = useRef<View>(null);
  const targetId = TAB_BUTTON_TARGETS[routeName];
  React.useEffect(
    () => (targetId ? registerTutorialTarget(targetId, ref) : undefined),
    [targetId]
  );

  const iconColor = focused ? THEME.colors.onPrimary : THEME.colors.ink;
  const renderIcon = () => {
    switch (routeName) {
      case 'index':
        return <Home size={iconSize} color={iconColor} strokeWidth={2.5} />;
      case 'calendar':
        return <CalendarIcon size={iconSize} color={iconColor} strokeWidth={2.5} />;
      case 'tasks':
        return <CheckSquare size={iconSize} color={iconColor} strokeWidth={2.5} />;
      case 'courses':
        return <BookOpen size={iconSize} color={iconColor} strokeWidth={2.5} />;
      default:
        return null;
    }
  };

  return (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.tabButtonWrap,
        { flex: focused ? 1.35 : 0.85 },
        pressed && motion.tactile && { transform: [{ translateY: 2 }] },
      ]}
    >
      <View style={[styles.tabItem, focused && styles.tabItemActive]}>
        {renderIcon()}
        {focused && (
          <Text
            style={[
              styles.tabLabel,
              { fontSize: labelSize, color: THEME.colors.onPrimary },
              styles.tabLabelActive,
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

function CurvedTabBar({
  state,
  descriptors,
  navigation,
  navScale,
  barHeight,
  fabSize,
  hidden,
}: any) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  if (hidden) return null;

  const floatingBottom = insets.bottom + 18;
  const maxRowW = Math.min(width - 32, Math.round(358 * navScale));
  const pillW = Math.max(210, maxRowW - fabSize - 8);
  const pillRadius = Math.round(barHeight * 0.44);

  const glassTop = THEME.isDark ? 'rgba(34, 34, 38, 0.86)' : 'rgba(255, 255, 255, 0.84)';
  const glassBottom = THEME.isDark ? 'rgba(22, 22, 26, 0.76)' : 'rgba(248, 248, 245, 0.70)';
  const glassBorder = THEME.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(23, 23, 23, 0.22)';

  const iconSize = Math.round(21 * navScale);
  const labelSize = Math.round(10 * navScale);

  const visibleRoutes = state.routes.filter((rItem: any) => rItem.name !== 'add');

  const renderRoute = (route: any) => {
    const routeIndex = state.routes.findIndex((rItem: any) => rItem.key === route.key);
    const focused = state.index === routeIndex;
    const { options } = descriptors[route.key];
    const label = options.title ?? route.name;

    const onPress = () => {
      if (focused) {
        const evt = SCROLL_TOP_EVENTS[route.name];
        if (evt) DeviceEventEmitter.emit(evt);
        return;
      }
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };

    return (
      <CurvedTabItem
        key={route.key}
        routeName={route.name}
        label={label}
        focused={focused}
        iconSize={iconSize}
        labelSize={labelSize}
        onPress={onPress}
      />
    );
  };

  return (
    <View
      style={[
        styles.tabBarOuter,
        {
          bottom: floatingBottom,
          height: barHeight,
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.tabBarPill,
          {
            maxWidth: pillW,
            height: barHeight,
            borderRadius: pillRadius,
            borderColor: glassBorder,
          },
        ]}
      >
        <Svg
          width="100%"
          height={barHeight}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id="navGlassGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={glassTop} />
              <Stop offset="1" stopColor={glassBottom} />
            </LinearGradient>
          </Defs>
          <Path
            d={`M 0 0 H ${pillW} V ${barHeight} H 0 Z`}
            fill="url(#navGlassGrad)"
          />
        </Svg>

        <View style={styles.tabBarRow}>
          {visibleRoutes.map(renderRoute)}
        </View>
      </View>

      {/* Spacer selebar tombol + bulat di paling kanan */}
      <View style={{ width: fabSize, height: fabSize }} pointerEvents="none" />
    </View>
  );
}

export default function TabsLayoutScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const pathname = usePathname();
  const isAddScreen = pathname === '/add' || pathname.startsWith('/add');
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Skala tengah yang seimbang untuk HP DPI rendah (314 dpi -> ~550dp) maupun HP standar (360-412dp)
  const navScale = Math.min(Math.max(width / 390, 0.95), 1.18);
  const barHeight = Math.round(58 * navScale);
  const fabSize = Math.round(52 * navScale);
  const plusSize = Math.round(26 * navScale);
  const maxRowW = Math.min(width - 32, Math.round(358 * navScale));
  const fabRightOffset = Math.max(16, (width - maxRowW) / 2);

  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [noCourseModalVisible, setNoCourseModalVisible] = useState<boolean>(false);
  const [noCourseKind, setNoCourseKind] = useState<'task' | 'exam' | 'schedule'>('schedule');
  const isMenuOpenRef = useRef<boolean>(false);
  const tutorial = useAppTutorial(pathname, isMenuOpen);
  // Langkah bertipe layar membuka layarnya sendiri, supaya latar sesuai dengan penjelasan
  const stepScreen = tutorial.step?.screen;
  useEffect(() => {
    if (stepScreen) router.navigate(stepScreen as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tutorial.index]);
  const [rootHeight, setRootHeight] = useState<number>(0);
  const { width: screenWidth } = useWindowDimensions();
  const rootRef = useRef<View>(null);
  const menuCardRef = useTutorialTarget<View>('add-menu');

  // Ukur posisi elemen asli yang disorot langkah tutorial (tepat di semua HP, dpi, dan tinggi tab bar).
  const stepTarget = tutorial.step?.target;
  const [measured, setMeasured] = useState<{ id: TutorialTargetId; rect: TargetRect | null } | null>(null);
  React.useEffect(() => {
    if (!stepTarget) return;
    let cancelled = false;
    const run = async () => {
      const rect = await measureTutorialTarget(stepTarget, rootRef.current);
      if (cancelled) return;
      setMeasured({
        id: stepTarget,
        rect,
      });
    };
    void run();
    // Ukur ulang setelah transisi tab/tata letak selesai.
    const timer = setTimeout(run, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [stepTarget, screenWidth, rootHeight]);
  const targetReady = !stepTarget || measured?.id === stepTarget;
  const geometry =
    stepTarget && measured?.id === stepTarget && measured.rect
      ? getTargetGeometry(stepTarget, measured.rect)
      : null;

  // Periksa apakah semester aktif memiliki mata kuliah terdaftar
  const hasCourses = useMemo(() => {
    const activeSem = getSemestersFromDb().find((s) => s.isActive);
    const courses = getCoursesFromDb(activeSem?.id);
    return courses.length > 0;
  }, [isMenuOpen]);

  // SATU Animated.Value TUNGGAL yang menggerakkan tombol dan card secara serempak di NATIVE DRIVER (60 FPS)
  const menuAnim = useRef(new Animated.Value(0)).current;
  const motion = useMotion();

  const openMenu = useCallback(() => {
    isMenuOpenRef.current = true;
    setIsMenuOpen(true);

    // Tegas dan tanpa membal (bukan spring) agar selaras dengan karakter brutalist
    Animated.timing(menuAnim, {
      toValue: 1,
      duration: motion.ms(THEME.motion.duration.base),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [menuAnim, motion]);

  const closeMenu = useCallback(
    (immediate = false) => {
      isMenuOpenRef.current = false;
      setIsMenuOpen(false);

      // Saat pindah layar, animasi native bisa terpotong dan menyisakan kartu samar:
      // hentikan dan nol-kan nilainya langsung.
      if (immediate) {
        menuAnim.stopAnimation();
        menuAnim.setValue(0);
        return;
      }

      Animated.timing(menuAnim, {
        toValue: 0,
        duration: motion.ms(THEME.motion.duration.fast),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished && !isMenuOpenRef.current) menuAnim.setValue(0);
      });
    },
    [menuAnim, motion]
  );

  const toggleMenu = useCallback(() => {
    if (isMenuOpenRef.current) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [openMenu, closeMenu]);

  const handleSelectAction = (action: 'task' | 'schedule' | 'exam' | 'personal') => {
    closeMenu(true);
    if (action !== 'personal') {
      const activeSem = getSemestersFromDb().find((s) => s.isActive);
      const courses = getCoursesFromDb(activeSem?.id);
      if (courses.length === 0) {
        setNoCourseKind(action === 'task' || action === 'exam' ? action : 'schedule');
        setNoCourseModalVisible(true);
        return;
      }
    }
    router.push({ pathname: '/(tabs)/add', params: { type: action } });
  };

  // Interpolasi transformasi Popover Card serempak dengan tombol (Native Driver)
  const popoverScale = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const popoverTranslateY = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <View
      ref={rootRef}
      collapsable={false}
      style={{ flex: 1 }}
      onLayout={(e) => setRootHeight(e.nativeEvent.layout.height)}
    >
      <Tabs
        backBehavior="firstRoute"
        tabBar={(props: any) => (
          <CurvedTabBar
            {...props}
            navScale={navScale}
            barHeight={barHeight}
            fabSize={fabSize}
            hidden={isAddScreen || keyboardVisible}
          />
        )}
        screenOptions={{
          headerShown: false,
          // Transisi pindah tab: fade cepat (sebelumnya potong langsung tanpa animasi)
          animation: motion.enabled ? 'fade' : 'none',
          transitionSpec: {
            animation: 'timing',
            config: { duration: motion.ms(THEME.motion.duration.fast) },
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.home'),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: t('tabs.agenda'),
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: '',
          }}
        />
        <Tabs.Screen
          name="tasks"
          options={{
            title: t('tabs.tasks'),
          }}
        />
        <Tabs.Screen
          name="courses"
          options={{
            title: t('tabs.courses'),
          }}
        />
      </Tabs>

      {/* Popover Action Menu Mengambang di atas Tombol + */}
      {!isAddScreen && (
        <>
          {/* Dim Backdrop Transparan */}
          <Animated.View
        pointerEvents={isMenuOpen ? 'auto' : 'none'}
        style={[
          styles.popoverOverlay,
          { opacity: menuAnim },
        ]}
      >
        <TouchableWithoutFeedback onPress={() => closeMenu()}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
      </Animated.View>

      {/* Floating Popover Card dengan Beak Arrow (-----v-----) */}
      <Animated.View
        pointerEvents={isMenuOpen ? 'box-none' : 'none'}
        style={[
          styles.popoverContainer,
          {
            opacity: menuAnim,
            transform: [
              { scale: popoverScale },
              { translateY: popoverTranslateY },
            ],
          },
        ]}
      >
            <View ref={menuCardRef} collapsable={false} style={styles.popoverCard}>
              {/* Header Popover */}
              <View style={styles.popoverHeader}>
                <View>
                  <Text style={styles.popoverTitle}>{t('tabs.addTitle')}</Text>
                  <Text style={styles.popoverSubtitle}>{t('tabs.addSubtitle')}</Text>
                </View>
                <Pressable
                  onPress={() => closeMenu()}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('tabs.closeAddMenu')}
                >
                  <X size={24} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Action Rows */}
              <View style={styles.popoverRows}>
                {!hasCourses ? (
                  // Skenario Saat Belum Ada Mata Kuliah:
                  // 1. Aktivitas pribadi dipindah ke paling atas & berstatus aktif/primary
                  // 2. Tugas, Jadwal, & Ujian di-disable dengan badge 'Butuh Matkul' & info edukatif
                  <>
                    {/* 1. Aktivitas Pribadi (Prioritas Utama & Aktif) */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemPrimary]}
                      onPress={() => handleSelectAction('personal')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.personalLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={styles.popoverIconBox}>
                          <User size={26} color={THEME.colors.ink} strokeWidth={2.5} />
                        </View>
                        <View>
                          <Text style={[styles.popoverRowTitle, styles.popoverRowTextOnPrimary]}>{t('tabs.personal')}</Text>
                          <Text style={[styles.popoverRowSubtitle, styles.popoverRowTextOnPrimary]}>{t('tabs.personalSub')}</Text>
                        </View>
                      </View>
                      <ChevronRight size={26} color={THEME.colors.onPrimary} strokeWidth={2.5} />
                    </Pressable>

                    {/* 2. Tugas baru (Disabled) */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemDisabled]}
                      onPress={() => handleSelectAction('task')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.taskLockedLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={[styles.popoverIconBox, { opacity: 0.6 }]}>
                          <CheckSquare size={26} color={THEME.colors.muted} strokeWidth={2} />
                        </View>
                        <View>
                          <Text style={[styles.popoverRowTitle, { color: THEME.colors.muted }]}>{t('tabs.task')}</Text>
                          <Text style={styles.popoverRowSubtitle}>{t('tabs.lockedSub')}</Text>
                        </View>
                      </View>
                      <View style={styles.popoverLockBadge} accessibilityLabel={t('tabs.needCourseBadge')}>
                        <Lock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                      </View>
                    </Pressable>

                    {/* 3. Ujian / Praktikum (Disabled) */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemDisabled]}
                      onPress={() => handleSelectAction('exam')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.examLockedLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={[styles.popoverIconBox, { opacity: 0.6 }]}>
                          <FlaskConical size={26} color={THEME.colors.muted} strokeWidth={2} />
                        </View>
                        <View>
                          <Text style={[styles.popoverRowTitle, { color: THEME.colors.muted }]}>{t('tabs.exam')}</Text>
                          <Text style={styles.popoverRowSubtitle}>{t('tabs.lockedSub')}</Text>
                        </View>
                      </View>
                      <View style={styles.popoverLockBadge} accessibilityLabel={t('tabs.needCourseBadge')}>
                        <Lock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                      </View>
                    </Pressable>
                  </>
                ) : (
                  // Skenario Normal: Seluruh opsi tersedia aktif
                  <>
                    {/* 1. Tugas Baru */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemPrimary]}
                      onPress={() => handleSelectAction('task')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.taskLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={styles.popoverIconBox}>
                          <CheckSquare size={26} color={THEME.colors.ink} strokeWidth={2.5} />
                        </View>
                        <View>
                          <Text style={[styles.popoverRowTitle, styles.popoverRowTextOnPrimary]}>{t('tabs.task')}</Text>
                          <Text style={[styles.popoverRowSubtitle, styles.popoverRowTextOnPrimary]}>{t('tabs.taskSub')}</Text>
                        </View>
                      </View>
                      <ChevronRight size={26} color={THEME.colors.onPrimary} strokeWidth={2.5} />
                    </Pressable>

                    {/* 2. Ujian / Praktikum */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemSurface]}
                      onPress={() => handleSelectAction('exam')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.examLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={styles.popoverIconBox}>
                          <FlaskConical size={26} color={THEME.colors.ink} strokeWidth={2} />
                        </View>
                        <View>
                          <Text style={styles.popoverRowTitle}>{t('tabs.exam')}</Text>
                          <Text style={styles.popoverRowSubtitle}>{t('tabs.examSub')}</Text>
                        </View>
                      </View>
                      <ChevronRight size={26} color={THEME.colors.ink} strokeWidth={2.5} />
                    </Pressable>

                    {/* 4. Aktivitas Pribadi */}
                    <Pressable
                      style={[styles.popoverRowItem, styles.popoverRowItemSurface]}
                      onPress={() => handleSelectAction('personal')}
                      accessibilityRole="button"
                      accessibilityLabel={t('tabs.personalLabel')}
                    >
                      <View style={styles.popoverRowLeft}>
                        <View style={styles.popoverIconBox}>
                          <User size={26} color={THEME.colors.ink} strokeWidth={2} />
                        </View>
                        <View>
                          <Text style={styles.popoverRowTitle}>{t('tabs.personal')}</Text>
                          <Text style={styles.popoverRowSubtitle}>{t('tabs.personalSub')}</Text>
                        </View>
                      </View>
                      <ChevronRight size={26} color={THEME.colors.ink} strokeWidth={2.5} />
                    </Pressable>
                  </>
                )}
              </View>

              {/* Segitiga Panah ke Bawah (-----v-----) yang Menunjuk Tepat ke Tombol + */}
              <View style={styles.popoverArrow} />
            </View>
          </Animated.View>
        </>
      )}

      {/* Tombol FAB Tunggal: Bulat terpisah di paling ujung kanan sejajar navbar */}
      {!isAddScreen && !keyboardVisible && (
        <View
          style={[
            styles.fabCenterFloating,
            {
              right: fabRightOffset,
              bottom: insets.bottom + 18 + Math.round((barHeight - fabSize) / 2),
            },
          ]}
          pointerEvents={tutorial.step && tutorial.step.target !== 'fab' ? 'none' : 'box-none'}
        >
          <FabCenterButton
            menuAnim={menuAnim}
            onPress={toggleMenu}
            fabSize={fabSize}
            plusSize={plusSize}
          />
        </View>
      )}

      {/* Tutorial penggunaan pertama kali (sekali saja, setelah onboarding) */}
      {tutorial.step && tutorial.index !== null && rootHeight > 0 && targetReady && (
        <KawalCoachmark
          stepLabel={t('tutorial.step', { current: tutorial.index + 1, total: tutorial.total })}
          index={tutorial.index}
          total={tutorial.total}
          title={t(`tutorial.${tutorial.step.id}.title`)}
          body={t(
            tutorial.step.id === 'menu' && !hasCourses
              ? 'tutorial.menu.bodyLocked'
              : `tutorial.${tutorial.step.id}.body`
          )}
          skipLabel={t('tutorial.skip')}
          prevLabel={t('tutorial.prev')}
          canPrev={tutorial.index > 0}
          onPrev={() => {
            const i = tutorial.index ?? 0;
            // Menu tambah ditutup saat mundur; dari Tugas mundur ke langkah tombol + (menu tidak lagi terbuka)
            if (isMenuOpenRef.current) closeMenu(true);
            const prevId = TUTORIAL_STEPS[i - 1]?.id;
            tutorial.goTo(prevId === 'menu' ? i - 2 : i - 1);
          }}
          nextLabel={t('tutorial.next')}
          placement={tutorial.step.placement}
          target={geometry?.hole}
          highlight={geometry?.highlight}
          interactive={isTapStep(tutorial.step)}
          dimmed={tutorial.step.id !== 'menu'}
          containerHeight={rootHeight}
          onNext={() => {
            // Langkah menu: tutup menu tambah sebelum lanjut ke tab berikutnya.
            // Langkah tekan tombol +: Lanjut membuka menunya, lalu tutorial maju otomatis
            if (tutorial.step?.advance.type === 'menuOpen') {
              openMenu();
              return;
            }
            if (tutorial.step?.id === 'menu') closeMenu();
            tutorial.next();
          }}
          onSkip={() => {
            if (isMenuOpenRef.current) closeMenu();
            tutorial.skip();
          }}
        />
      )}

      {/* Modal Peringatan: Tambah Agenda Membutuhkan Mata Kuliah */}
      <KawalConfirmModal
        visible={noCourseModalVisible}
        title={t('tabs.needCourseTitle')}
        message={t(noCourseKind === 'task' ? 'tabs.needCourseTask' : noCourseKind === 'exam' ? 'tabs.needCourseExam' : 'tabs.needCourseSchedule')}
        variant="warning"
        confirmLabel={t('tabs.addCourse')}
        cancelLabel={t('tabs.later')}
        onConfirm={() => {
          setNoCourseModalVisible(false);
          router.push('/(tabs)/courses');
        }}
        onCancel={() => setNoCourseModalVisible(false)}
      />
    </View>
  );
}
