import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { View, Animated, TouchableWithoutFeedback, Easing, DeviceEventEmitter, useWindowDimensions } from 'react-native';
import { useMotion } from '../../features/device/useMotion.ts';
import { NAV_COVERED_EVENT, NAV_HIDDEN_EVENT, OPEN_ADD_MENU_EVENT } from '../../features/device/navEvents.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { KawalCoachmark } from '../../components/ui/KawalCoachmark.tsx';
import { useAppTutorial } from '../../hooks/useAppTutorial.ts';
import { TUTORIAL_STEPS, getTargetGeometry, isTapStep, type TutorialTargetId } from '../../domain/tutorial.ts';
import { measureTutorialTarget, type TargetRect } from '../../features/tutorial/tutorialTargets.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { blendHex } from '../../theme/scheme.ts';
import { NavBar, type NavBarProps } from './components/NavBar.tsx';
import { AddButton } from './components/AddButton.tsx';
import { AddPanel, type AddAction } from './components/AddPanel.tsx';
import { createStyles } from './tabs.styles.ts';

const SCROLL_TOP_TABS = ['index', 'calendar', 'tasks', 'courses'] as const;
const TAB_TITLE_KEYS = { index: 'home', calendar: 'agenda', tasks: 'tasks', courses: 'courses' } as const;
const SCROLL_TOP_EVENTS = {
  index: 'scrollToTop_home',
  calendar: 'scrollToTop_calendar',
  tasks: 'scrollToTop_tasks',
  courses: 'scrollToTop_courses',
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
  const tutorial = useAppTutorial(pathname, isMenuOpen);
  const [navIdle, setNavIdle] = useState(false);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NAV_HIDDEN_EVENT, setNavIdle);
    return () => sub.remove();
  }, []);
  const [navCovered, setNavCovered] = useState(false);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NAV_COVERED_EVENT, setNavCovered);
    return () => sub.remove();
  }, []);
  // Hanya Kalender dan gaya melayang; saat tutorial atau menu Tambah terbuka navbar tetap ada.
  const navHidden = navIdle && THEME.kawal.look.navStyle === 'FLOATING' && pathname === '/calendar' && !tutorial.step && !isMenuOpen;
  const stepScreen = tutorial.step?.screen;
  useEffect(() => {
    if (stepScreen) router.navigate(stepScreen as never);
  }, [tutorial.index]);
  const [rootHeight, setRootHeight] = useState<number>(0);
  const { width: screenWidth } = useWindowDimensions();
  const rootRef = useRef<View>(null);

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

  const hasCourses = useMemo(() => {
    const activeSem = getSemestersFromDb().find((s) => s.isActive);
    const courses = getCoursesFromDb(activeSem?.id);
    return courses.length > 0;
  }, [isMenuOpen]);

  const menuAnim = useRef(new Animated.Value(0)).current;
  const motion = useMotion();

  const openMenu = useCallback(() => {
    isMenuOpenRef.current = true;
    setIsMenuOpen(true);

    Animated.timing(menuAnim, {
      toValue: 1,
      duration: motion.ms(THEME.motion.duration.base),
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
      <Tabs
        backBehavior="firstRoute"
        tabBar={(props: NavBarProps) => <NavBar {...props} hidden={navHidden || navCovered} />}
        screenOptions={{
          headerShown: false,
          animation: motion.enabled ? 'fade' : 'none',
          transitionSpec: {
            animation: 'timing',
            config: { duration: motion.ms(THEME.motion.duration.fast) },
          },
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

      {/* Bilah jam di luar jangkauan tirai: di Beranda warnanya disamakan dengan kepala yang meredup. */}
      {isMenuOpen && pathname === '/' && (
        <StatusBar
          animated
          style={THEME.isDark ? 'light' : 'dark'}
          backgroundColor={blendHex(THEME.kawal.hero.bg, THEME.kawal.colors.bg, THEME.kawal.nav.scrimOpacity)}
        />
      )}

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
            disabled={!!tutorial.step && tutorial.step.target !== 'fab'}
            onPress={toggleMenu}
          />
        </>
      )}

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

      <KawalConfirmModal
        visible={noCourseModalVisible}
        title={t('tabs.needCourseTitle')}
        message={t(noCourseKind === 'task' ? 'tabs.needCourseTask' : noCourseKind === 'exam' ? 'tabs.needCourseExam' : 'tabs.needCoursePracticum')}
        variant="warning"
        confirmLabel={t('tabs.addCourse')}
        cancelLabel={t('tabs.later')}
        onConfirm={() => {
          setNoCourseModalVisible(false);
          router.push('/course-form');
        }}
        onCancel={() => setNoCourseModalVisible(false)}
      />
    </View>
  );
}
