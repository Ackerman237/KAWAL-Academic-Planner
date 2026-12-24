import React, { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
  type WithTimingConfig,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import type { TutorialTargetId } from '../../../domain/tutorial.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './navBar.styles.ts';

export interface PillTab {
  key: string;
  icon: LucideIcon;
  activeSize: number;
  target: TutorialTargetId;
  label: string;
  active: boolean;
  onPress: () => void;
}

// Ketebalan garis ikon di Figma 1.75px; lucide menghitungnya pada bidang 24.
export const iconStroke = (size: number) => (1.75 * 24) / size;

/**
 * Pil navbar melayang. Sorotan dan tab bergeser ke tempat barunya dengan waktu yang sama.
 * Digerakkan Reanimated di utas UI, supaya tidak tersendat saat layar tab yang dituju dimuat.
 */
export function FloatingPill({ tabs }: { tabs: PillTab[] }) {
  const styles = useThemedStyles(createStyles);
  const { nav, size, space, border } = useTheme().theme.kawal;
  const { width: screenWidth } = useWindowDimensions();
  const motion = useMotion();
  const padX = screenWidth < nav.compactBelow ? space.s8 : space.s16;

  const [pillWidth, setPillWidth] = useState(0);
  const [labels, setLabels] = useState<Record<string, number>>({});
  const activeIndex = tabs.findIndex((tab) => tab.active);
  const ready = pillWidth > 0 && tabs.every((tab) => labels[tab.key] !== undefined);

  // Lebar tiap tab saat terpilih, dan letak sorotan yang dituju (dihitung seperti `space-between`).
  const openWidth = (tab: PillTab) => padX * 2 + tab.activeSize + space.s8 + (labels[tab.key] ?? 0);
  const widths = tabs.map((tab) => (tab.active ? openWidth(tab) : size.touch));
  const content = pillWidth - (border.thin + space.s8) * 2;
  const between = Math.max(space.s4, (content - widths.reduce((a, b) => a + b, 0)) / Math.max(1, tabs.length - 1));
  const lefts = widths.map((_, i) => space.s8 + widths.slice(0, i).reduce((sum, w) => sum + w + between, 0));
  const left = lefts[activeIndex] ?? 0;
  const width = widths[activeIndex] ?? 0;
  const timing: WithTimingConfig = { duration: motion.ms(nav.slideMs), easing: Easing.out(Easing.cubic) };

  const highlight = useAnimatedStyle(() => ({
    width: withTiming(width, timing),
    transform: [{ translateX: withTiming(left, timing) }],
  }));
  return (
    <View style={styles.pill} accessibilityRole="tablist" onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}>
      {ready && <Animated.View style={[styles.highlight, highlight]} />}
      {ready && tabs.map((tab, i) => (
        <PillButton key={tab.key} tab={tab} x={lefts[i]!} width={widths[i]!} openWidth={openWidth(tab)} padX={padX} timing={timing} />
      ))}
      {/* Label tak terlihat: lebar aslinya dipakai menghitung lebar tab terpilih. */}
      {/* `none` wajib: tanpa itu label ini menutupi tombol di bawahnya dan menelan ketukan. */}
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {tabs.map((tab) => (
          <Text
            key={tab.key}
            style={styles.label}
            numberOfLines={1}
            onLayout={(e) => {
              const measured = Math.ceil(e.nativeEvent.layout.width);
              setLabels((all) => (all[tab.key] === measured ? all : { ...all, [tab.key]: measured }));
            }}
          >
            {tab.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function PillButton({ tab, x, width, openWidth, padX, timing }: {
  tab: PillTab;
  x: number;
  width: number;
  openWidth: number;
  padX: number;
  timing: WithTimingConfig;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors, size, nav } = useTheme().theme.kawal;
  const ref = useTutorialTarget<View>(tab.target);
  const Icon = tab.icon;
  const idleLeft = (size.touch - nav.idleIcon) / 2;

  const progress = useDerivedValue(() => withTiming(tab.active ? 1 : 0, timing));
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(x, timing) }] }));
  const shift = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * (padX - idleLeft) }] }));
  const idleIcon = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const activeIcon = useAnimatedStyle(() => ({ opacity: progress.value }));
  // Tulisan baru muncul di paruh kedua, jadi tulisan lama sudah hilang sebelum tab lain melewatinya.
  const label = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0.5, 1], [0, 1], 'clamp') }));

  return (
    <Animated.View style={[styles.place, place]}>
      <Pressable
        ref={ref}
        collapsable={false}
        onPress={tab.onPress}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: tab.active }}
        style={[styles.slot, { width }]}
      >
        <Animated.View style={[styles.slotContent, { width: openWidth, paddingLeft: idleLeft }, shift]}>
          <View>
            <Animated.View style={idleIcon}>
              <Icon size={nav.idleIcon} strokeWidth={iconStroke(nav.idleIcon)} color={colors.textMuted} />
            </Animated.View>
            <Animated.View style={[styles.iconOver, activeIcon]}>
              <Icon size={tab.activeSize} strokeWidth={iconStroke(tab.activeSize)} color={colors.onPrimary} />
            </Animated.View>
          </View>
          <Animated.Text style={[styles.label, styles.slotLabel, label]} numberOfLines={1}>
            {tab.label}
          </Animated.Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
