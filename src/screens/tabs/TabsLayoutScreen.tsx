import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View, Text, Animated, TouchableWithoutFeedback, Easing, StyleSheet, DeviceEventEmitter, useWindowDimensions } from 'react-native';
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

function FabCenterButton({
  menuAnim,
  onPress,
}: {
  menuAnim: Animated.Value;
  onPress: () => void;
}) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const fabRef = useTutorialTarget<View>('fab');
  const spin = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  const [pressed, setPressed] = useState(false);
  const pressShift = pressed ? THEME.fab.shadowOffset : 0;

  return (
    <View style={styles.fabContainer}>
      <View style={styles.fabShadow} />
      <View
        ref={fabRef}
        collapsable={false}
        style={[
          styles.fabButton,
          { transform: [{ translateX: pressShift }, { translateY: pressShift }] },
        ]}
      >
        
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
            <Plus size={28} color={THEME.colors.onPrimary} strokeWidth={3} />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const TAB_BUTTON_TARGETS: Record<string, TutorialTargetId> = {
  'tutorial-tab-index': 'tab-home',
  'tutorial-tab-calendar': 'tab-agenda',
  'tutorial-tab-tasks': 'tab-tasks',
  'tutorial-tab-courses': 'tab-courses',
};

function TabBarButton(props: any) {
  const motion = useMotion();
  const ref = useRef<View>(null);
  const targetId = props.testID ? TAB_BUTTON_TARGETS[props.testID] : undefined;
  React.useEffect(
    () => (targetId ? registerTutorialTarget(targetId, ref) : undefined),
    [targetId]
  );
  return (
    <Pressable
      {...props}
      ref={ref}
      collapsable={false}
      style={({ pressed }) => [
        props.style,
        pressed && motion.tactile && { transform: [{ translateY: 2 }] },
      ]}
    />
  );
}

export default function TabsLayoutScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const pathname = usePathname();
  const isAddScreen = pathname === '/add' || pathname.startsWith('/add');

  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [noCourseModalVisible, setNoCourseModalVisible] = useState<boolean>(false);
  const [noCourseKind, setNoCourseKind] = useState<'task' | 'exam'>('task');
  const isMenuOpenRef = useRef<boolean>(false);
  const tutorial = useAppTutorial(pathname, isMenuOpen);
  const stepScreen = tutorial.step?.screen;
  useEffect(() => {
    if (stepScreen) router.navigate(stepScreen as never);
  }, [tutorial.index]);
  const [rootHeight, setRootHeight] = useState<number>(0);
  const { width: screenWidth } = useWindowDimensions();
  const rootRef = useRef<View>(null);
  const menuCardRef = useTutorialTarget<View>('add-menu');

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

  const handleSelectAction = (action: 'task' | 'exam' | 'personal') => {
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
        screenOptions={{
          headerShown: false,
          animation: motion.enabled ? 'fade' : 'none',
          transitionSpec: {
            animation: 'timing',
            config: { duration: motion.ms(THEME.motion.duration.fast) },
          },
          tabBarShowLabel: true,
          tabBarHideOnKeyboard: true,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: THEME.colors.ink,
          tabBarInactiveTintColor: THEME.colors.ink,
          tabBarLabelStyle: styles.tabLabel,
          tabBarButton: (props: any) => <TabBarButton {...props} />,
        }}
      >
        <Tabs.Screen
          name="index"
          listeners={({ navigation }: any) => ({
            tabPress: () => {
              if (navigation.isFocused()) {
                DeviceEventEmitter.emit('scrollToTop_home');
              }
            },
          })}
          options={{
            title: t('tabs.home'),
            tabBarButtonTestID: 'tutorial-tab-index',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Home size={20} color={focused ? THEME.colors.onPrimary : color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          listeners={({ navigation }: any) => ({
            tabPress: () => {
              if (navigation.isFocused()) {
                DeviceEventEmitter.emit('scrollToTop_calendar');
              }
            },
          })}
          options={{
            title: t('tabs.agenda'),
            tabBarButtonTestID: 'tutorial-tab-calendar',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <CalendarIcon size={20} color={focused ? THEME.colors.onPrimary : color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: '',
            tabBarStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="tasks"
          listeners={({ navigation }: any) => ({
            tabPress: () => {
              if (navigation.isFocused()) {
                DeviceEventEmitter.emit('scrollToTop_tasks');
              }
            },
          })}
          options={{
            title: t('tabs.tasks'),
            tabBarButtonTestID: 'tutorial-tab-tasks',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <CheckSquare size={20} color={focused ? THEME.colors.onPrimary : color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="courses"
          listeners={({ navigation }: any) => ({
            tabPress: () => {
              if (navigation.isFocused()) {
                DeviceEventEmitter.emit('scrollToTop_courses');
              }
            },
          })}
          options={{
            title: t('tabs.courses'),
            tabBarButtonTestID: 'tutorial-tab-courses',
            tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <BookOpen size={20} color={focused ? THEME.colors.onPrimary : color} strokeWidth={2.5} />
              </View>
            ),
          }}
        />
      </Tabs>

      {!isAddScreen && (
        <>
          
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

              <View style={styles.popoverRows}>
                {!hasCourses ? (
                  <>
                    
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
                  <>
                    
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

              <View style={styles.popoverArrow} />
            </View>
          </Animated.View>
        </>
      )}

      {!isAddScreen && (
        <View
          style={styles.fabCenterFloating}
          pointerEvents={tutorial.step && tutorial.step.target !== 'fab' ? 'none' : 'box-none'}
        >
          <FabCenterButton
            menuAnim={menuAnim}
            onPress={toggleMenu}
          />
        </View>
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
