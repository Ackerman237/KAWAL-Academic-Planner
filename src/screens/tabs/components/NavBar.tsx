import React, { useEffect, useState } from 'react';
import { Animated, Easing, Keyboard, Text, View, useWindowDimensions } from 'react-native';
import { BookOpen, Calendar, House, SquareCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { pillGap } from '../../../domain/navShape.ts';
import { useNavBar } from '../../../components/ui/useNavBar.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import type { TutorialTargetId } from '../../../domain/tutorial.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import { MergedBar } from './MergedBar.tsx';
import { createStyles } from './navBar.styles.ts';

interface TabItem {
  icon: LucideIcon;
  activeSize: number;
  target: TutorialTargetId;
}

const TABS: Record<string, TabItem> = {
  index: { icon: House, activeSize: 20, target: 'tab-home' },
  calendar: { icon: Calendar, activeSize: 20, target: 'tab-agenda' },
  tasks: { icon: SquareCheck, activeSize: 22, target: 'tab-tasks' },
  courses: { icon: BookOpen, activeSize: 22, target: 'tab-courses' },
};

/** Sisi tab di bilah menempel: 0 kiri tombol tambah, 1 kanan. */
const TAB_SIDE: Record<string, number> = { index: 0, calendar: 0, tasks: 1, courses: 1 };

// Ketebalan garis ikon di Figma 1.75px; lucide menghitungnya pada bidang 24.
const iconStroke = (size: number) => (1.75 * 24) / size;

function TabButton({ item, label, active, merged, narrow, onPress }: {
  item: TabItem;
  label: string;
  active: boolean;
  /** Di bilah menempel; `narrow` saat tab tetangganya yang terpilih. */
  merged: boolean;
  narrow: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const ref = useTutorialTarget<View>(item.target);
  const Icon = item.icon;
  const { width } = useWindowDimensions();
  const compact = !merged && width < theme.kawal.nav.compactBelow;
  const size = !active ? 22 : merged ? theme.kawal.nav.merged.tabIcon : item.activeSize;
  const idleStyle = merged ? [styles.barIdle, narrow && styles.barIdleNarrow] : styles.idleTab;
  return (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={active ? [styles.activeTab, merged && styles.barActive, compact && styles.activeCompact] : idleStyle}
    >
      <Icon
        size={size}
        strokeWidth={iconStroke(size)}
        color={active ? theme.kawal.colors.onPrimary : theme.kawal.colors.textMuted}
      />
      {active && (
        <Text style={merged ? styles.barLabel : styles.label} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// Bagian dari props tab bar yang dipakai di sini. Tipe asli dari React Navigation terbaca `any`
// lewat expo-router di proyek ini, jadi ditulis sendiri.
export interface NavBarProps {
  state: { index: number; routes: { key: string; name: string; params?: object }[] };
  descriptors: Record<string, { options: { title?: string } } | undefined>;
  navigation: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
}

export function NavBar({ state, descriptors, navigation, hidden }: NavBarProps & { hidden?: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { placement, bottom, barHeight } = useNavBar();
  const { width } = useWindowDimensions();
  const { nav } = useTheme().theme.kawal;
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Pil melayang tidak hilang seketika: ia turun sambil memudar, lalu naik lagi.
  const motion = useMotion();
  const [shown] = useState(() => new Animated.Value(hidden ? 0 : 1));
  useEffect(() => {
    Animated.timing(shown, {
      toValue: hidden ? 0 : 1,
      duration: motion.ms(nav.hideMs),
      // Turun dengan awal yang sudah terlihat bergerak, bukan diam lalu lenyap.
      easing: hidden ? Easing.inOut(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [hidden, motion, nav.hideMs, shown]);

  const current = state.routes[state.index]?.name;
  const merged = placement === 'CENTER';
  if ((hidden && merged) || keyboardOpen || !current || !TABS[current]) return null;
  const tabs = state.routes.flatMap((route, index) => {
    const item = TABS[route.name];
    if (!item) return [];
    const active = state.index === index;
    return [
      {
        active,
        button: (
          <TabButton
            key={route.key}
            item={item}
            label={descriptors[route.key]?.options.title ?? route.name}
            active={active}
            merged={merged}
            narrow={(TAB_SIDE[route.name] ?? 0) === (TAB_SIDE[current] ?? 0)}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
          />
        ),
      },
    ];
  });

  if (merged) return <MergedBar height={barHeight} groups={[tabs.slice(0, 2), tabs.slice(2)]} />;

  return (
    <Animated.View
      style={[
        styles.wrap,
        styles[placement],
        {
          bottom,
          opacity: shown,
          transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [barHeight + bottom, 0] }) }],
        },
      ]}
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
    >
      <View style={styles.pill} accessibilityRole="tablist">
        {tabs.map((tab) => tab.button)}
      </View>
      <View style={{ width: pillGap(width, nav.sideMargin, nav.minGap, nav.fullGapFrom) }} />
    </Animated.View>
  );
}
