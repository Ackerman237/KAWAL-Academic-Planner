import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Tabs, useGlobalSearchParams, useRouter, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View, Animated, StatusBar, TouchableWithoutFeedback, Easing, BackHandler, DeviceEventEmitter, useWindowDimensions } from 'react-native';
import { useMotion } from '../../features/device/useMotion.ts';
import { ADD_ACTION_EVENT, NAV_COVERED_EVENT, OPEN_ADD_MENU_EVENT } from '../../features/device/navEvents.ts';
import { useRouterReady } from '../../features/device/routerReady.ts';
import { useIdleNav } from './useIdleNav.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { AppSpotlight } from '../../components/ui/kawal/AppSpotlight.tsx';
import { useAppTutorial } from '../../hooks/useAppTutorial.ts';
import { spotlightHole, tourTextKey } from '../../domain/tutorial.ts';
import { TOUR_KAYO } from '../../features/tutorial/tipIcons.ts';
import { useMeasuredTarget } from '../../features/tutorial/useMeasuredTarget.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { onboardingRepo } from '../../data/repositories/onboardingRepo.ts';
import { blendHex } from '../../theme/scheme.ts';
import { NavBar, type NavBarProps } from './components/NavBar.tsx';
import { AddButton } from './components/AddButton.tsx';
import { ADD_ACTIONS, AddPanel, type AddAction } from './components/AddPanel.tsx';
import { createStyles } from './tabs.styles.ts';

const SCROLL_TOP_TABS = ['index', 'calendar', 'tasks', 'courses'] as const;
const TAB_TITLE_KEYS = { index: 'home', calendar: 'agenda', tasks: 'tasks', courses: 'courses' } as const;
const SCROLL_TOP_EVENTS = {
  index: 'scrollToTop_home',
  calendar: 'scrollToTop_calendar',
  tasks: 'scrollToTop_tasks',
  courses: 'scrollToTop_courses',
} as const;

const TAB_PATHS = ['/', '/calendar', '/tasks', '/courses'];
const NO_TARGETS = [] as const;

const NEED_COURSE_KEYS = {
  task: 'tabs.needCourseTask',
  schedule: 'scheduleForm.needCourseMsg',
  practicum: 'tabs.needCoursePracticum',
  exam: 'tabs.needCourseExam',
} as const;

export default function TabsLayoutScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const pathname = usePathname();
  const isAddScreen = pathname === '/add' || pathname.startsWith('/add');

  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [noCourseModalVisible, setNoCourseModalVisible] = useState<boolean>(false);
  const [noCourseKind, setNoCourseKind] = useState<Exclude<AddAction, 'personal'>>('task');
  const isMenuOpenRef = useRef<boolean>(false);

  const hasCourses = useMemo(() => {
    const activeSem = getSemestersFromDb().find((s) => s.isActive);
    return getCoursesFromDb(activeSem?.id).length > 0;
  }, [isMenuOpen, pathname]);

  const tutorial = useAppTutorial(pathname, isMenuOpen, hasCourses);
  const { view: tour, id: tourId, index: tourIndex } = tutorial;
  const idleNav = useIdleNav(THEME.kawal.nav.idleMs, pathname);
  const [navCovered, setNavCovered] = useState(false);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NAV_COVERED_EVENT, setNavCovered);
    return () => sub.remove();
  }, []);
  // Hanya gaya melayang; saat tutorial navbar tetap ada.
  const navHidden = idleNav.idle && THEME.kawal.look.navStyle === 'FLOATING' && !tour;
  const tourRoute = tour?.route;
  const routerReady = useRouterReady();
  useEffect(() => {
    if (tourRoute && routerReady) router.navigate(tourRoute as never);
  }, [tourIndex, tourRoute, routerReady]);
  const [rootHeight, setRootHeight] = useState<number>(0);
  const { width: screenWidth } = useWindowDimensions();
  const rootRef = useRef<View>(null);

  const tourReady = tour !== null && pathname === tour.path && rootHeight > 0 && (!tour.opensMenu || isMenuOpen);
  const target = useMeasuredTarget(
    tourReady ? `${tourId}:${tour.targets.join()}:${screenWidth}:${rootHeight}` : null,
    tour?.targets ?? NO_TARGETS,
    rootRef
  );
  const { tour: tourSizes } = THEME.kawal;
  const spot = tourReady && target?.found ? target.found : null;
  const tourMissing = target !== null && target.found === null;
  useEffect(() => {
    if (tourMissing && tourIndex !== null) tutorial.goTo(tourIndex + 1);
  }, [tourMissing, tourIndex]);

  const menuAnim = useRef(new Animated.Value(0)).current;
  const motion = useMotion();

  const openMenu = useCallback(() => {
    isMenuOpenRef.current = true;
    setIsMenuOpen(true);

    Animated.timing(menuAnim, {
      toValue: 1,
      duration: motion.ms(THEME.kawal.motion.base),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [menuAnim, motion]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(OPEN_ADD_MENU_EVENT, openMenu);
    return () => sub.remove();
  }, [openMenu]);

  const closeMenu = useCallback(
    (immediate = false) => {
      isMenuOpenRef.current = false;
      setIsMenuOpen(false);

      if (immediate) {
        menuAnim.stopAnimation();
        menuAnim.setValue(0);
        return;
      }

      Animated.timing(menuAnim, {
        toValue: 0,
        duration: motion.ms(THEME.kawal.motion.fast),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished && !isMenuOpenRef.current) menuAnim.setValue(0);
      });
    },
    [menuAnim, motion]
  );

  // Langkah menu tambah: dibuka oleh tur, dan ditutup lagi begitu pindah langkah.
  const tourOpensMenu = tour?.opensMenu === true && pathname === tour.path;
  useEffect(() => {
    if (tourOpensMenu && !isMenuOpenRef.current) openMenu();
  }, [tourOpensMenu, openMenu]);
  useEffect(() => {
    if (tourId !== 'add') return;
    return () => {
      if (isMenuOpenRef.current) closeMenu();
    };
  }, [tourId, closeMenu]);

  const toggleMenu = useCallback(() => {
    if (isMenuOpenRef.current) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [openMenu, closeMenu]);

  const handleSelectAction = (action: AddAction) => {
    closeMenu(true);
    if (action !== 'personal') {
      const activeSem = getSemestersFromDb().find((s) => s.isActive);
      const courses = getCoursesFromDb(activeSem?.id);
      if (courses.length === 0) {
        setNoCourseKind(action);
        setNoCourseModalVisible(true);
        return;
      }
    }
    router.push({ pathname: '/(tabs)/add', params: { type: action } });
  };

  const selectAction = useRef(handleSelectAction);
  selectAction.current = handleSelectAction;
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(ADD_ACTION_EVENT, (action: AddAction) => selectAction.current(action));
    return () => sub.remove();
  }, []);

  // Tombol di widget membuka "/?add=task"; "menu" membuka menunya.
  const { add } = useGlobalSearchParams<{ add?: string }>();
  useEffect(() => {
    if (!add || pathname !== '/' || !routerReady) return;
    router.setParams({ add: undefined });
    if (!onboardingRepo.hasCompletedOnboarding()) return;
    const action = ADD_ACTIONS.find((id) => id === add);
    if (action) selectAction.current(action);
    else if (!isMenuOpenRef.current) openMenu();
  }, [add, pathname, router, openMenu, routerReady]);

  // Bilah jam di luar jangkauan tirai, jadi warnanya disamakan dengan bagian atas layar yang meredup.
  const tourVisible = tour !== null && TAB_PATHS.includes(pathname) && rootHeight > 0;
  // Dipasang saat menu dibuka, jadi didahulukan dari "tekan sekali lagi untuk keluar" milik Beranda.
  // Selama tur, tombol kembali diurus sorotan tur.
  useEffect(() => {
    if (!isMenuOpen || tourVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeMenu();
      return true;
    });
    return () => sub.remove();
  }, [isMenuOpen, tourVisible, closeMenu]);
  const barDimmed = (isMenuOpen && pathname === '/') || tourVisible;
  const barColor = [
    isMenuOpen && ([THEME.kawal.colors.bg, THEME.kawal.nav.scrimOpacity] as const),
    tourVisible && ([tourSizes.scrim, tourSizes.scrimOpacity] as const),
  ].reduce<string>(
    (color, over) => (over ? blendHex(color, over[0], over[1]) : color),
    pathname === '/' ? THEME.kawal.hero.bg : THEME.kawal.colors.bg
  );

  const barStyle = THEME.isDark || tourVisible ? 'light-content' : 'dark-content';
  // Didorong ulang tiap sasaran siap, supaya menang atas bilah jam milik layar yang baru dibuka.
  useEffect(() => {
    if (!barDimmed) return;
    const entry = StatusBar.pushStackEntry({ backgroundColor: barColor, barStyle, animated: true });
    return () => StatusBar.popStackEntry(entry);
  }, [barDimmed, barColor, barStyle, spot?.id]);

  const scrollTopListeners = (name: (typeof SCROLL_TOP_TABS)[number]) =>
    ({ navigation }: any) => ({
      tabPress: () => {
        if (navigation.isFocused()) DeviceEventEmitter.emit(SCROLL_TOP_EVENTS[name]);
      },
    });

  return (
    <View
      ref={rootRef}
      collapsable={false}
      style={styles.root}
      onLayout={(e) => setRootHeight(e.nativeEvent.layout.height)}
    >
      {/* Hanya sentuhan di layar dan navbar yang membangunkannya; tombol tambah dan menunya tidak. */}
      <View style={styles.content} {...idleNav.handlers}>
      <Tabs
        backBehavior="firstRoute"
        tabBar={(props: NavBarProps) => <NavBar {...props} hidden={navHidden || navCovered} />}
        screenOptions={{
          headerShown: false,
          // Geser-pudar pendek; latar navigasi sewarna tema (app/_layout) jadi tidak berkedip.
          animation: motion.enabled ? 'shift' : 'none',
          sceneStyle: { backgroundColor: THEME.kawal.colors.bg },
        }}
      >
        {SCROLL_TOP_TABS.slice(0, 2).map((name) => (
          <Tabs.Screen
            key={name}
            name={name}
            listeners={scrollTopListeners(name)}
            options={{ title: t(`tabs.${TAB_TITLE_KEYS[name]}`) }}
          />
        ))}
        <Tabs.Screen name="add" options={{ title: '' }} />
        {SCROLL_TOP_TABS.slice(2).map((name) => (
          <Tabs.Screen
            key={name}
            name={name}
            listeners={scrollTopListeners(name)}
            options={{ title: t(`tabs.${TAB_TITLE_KEYS[name]}`) }}
          />
        ))}
      </Tabs>
      </View>

      {!isAddScreen && !navCovered && (
        <>
          <Animated.View
            pointerEvents={isMenuOpen ? 'auto' : 'none'}
            style={[styles.scrim, { opacity: menuAnim }]}
          >
            <TouchableWithoutFeedback onPress={() => closeMenu()}>
              <View style={styles.scrimFill} />
            </TouchableWithoutFeedback>
          </Animated.View>

          <AddPanel anim={menuAnim} open={isMenuOpen} hasCourses={hasCourses} onSelect={handleSelectAction} />

          <AddButton
            anim={menuAnim}
            open={isMenuOpen}
            disabled={tour !== null && !tour.touchable}
            onPress={toggleMenu}
          />
        </>
      )}

      {tourVisible && tourIndex !== null && (
        <AppSpotlight
          key={spot ? `${tourId}:${spot.id}` : 'waiting'}
          screen={{ width: screenWidth, height: rootHeight }}
          hole={spot && spotlightHole(spot.id, spot.rect, tourSizes)}
          kayo={spot ? TOUR_KAYO[spot.id] : undefined}
          title={spot ? t(`tutorial.steps.${tourTextKey(spot.id, hasCourses)}.title`) : ''}
          body={spot ? t(`tutorial.steps.${tourTextKey(spot.id, hasCourses)}.body`) : ''}
          index={tourIndex}
          total={tutorial.total}
          stepLabel={t('tutorial.step', { current: tourIndex + 1, total: tutorial.total })}
          skipLabel={t(tourIndex === 0 ? 'tutorial.skipTour' : 'tutorial.skip')}
          backLabel={t('tutorial.prev')}
          nextLabel={t(tourIndex === tutorial.total - 1 ? 'tutorial.finish' : 'tutorial.next')}
          tapLabel={t('tutorial.tapHint')}
          tap={tour?.tap}
          touchable={tour?.touchable}
          onBack={tourIndex > 0 ? () => tutorial.goTo(tourIndex - 1) : undefined}
          onNext={() => tutorial.goTo(tourIndex + 1)}
          // Langkah ketuk tanpa Lanjut: yang dilewati hanya langkah itu, sisa tur tetap jalan.
          onSkip={tour?.tap ? () => tutorial.goTo(tourIndex + 1) : tutorial.finish}
        />
      )}

      <AppDialog
        visible={noCourseModalVisible}
        onClose={() => setNoCourseModalVisible(false)}
        closeLabel={t('tabs.later')}
        title={t('tabs.needCourseTitle')}
        message={t(NEED_COURSE_KEYS[noCourseKind])}
      >
        <AppButton
          title={t('tabs.addCourse')}
          size="md"
          onPress={() => {
            setNoCourseModalVisible(false);
            router.push('/course-form');
          }}
        />
        <AppButton title={t('tabs.later')} variant="secondary" size="md" onPress={() => setNoCourseModalVisible(false)} />
      </AppDialog>
    </View>
  );
}
