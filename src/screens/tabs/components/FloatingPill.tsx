import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View, useWindowDimensions } from 'react-native';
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
 * Pil navbar melayang. Sorotan tab terpilih bergeser ke tab baru sambil lebarnya menyesuaikan
 * label, dan tab-tabnya ikut melebar atau menyempit dengan waktu yang sama.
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
  const left = space.s8 + widths.slice(0, activeIndex).reduce((sum, w) => sum + w + between, 0);
  const width = widths[activeIndex] ?? 0;

  const [highlight] = useState(() => ({ left: new Animated.Value(0), width: new Animated.Value(0) }));
  const [progress] = useState(() => tabs.map((tab) => new Animated.Value(tab.active ? 1 : 0)));
  const placed = useRef(false);

  useEffect(() => {
    if (!ready) return;
    const duration = placed.current ? motion.ms(nav.slideMs) : 0;
    placed.current = true;
    const to = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });
    Animated.parallel([
      to(highlight.left, left),
      to(highlight.width, width),
      ...progress.map((value, i) => to(value, i === activeIndex ? 1 : 0)),
    ]).start();
  }, [ready, left, width, activeIndex, motion, nav.slideMs, highlight, progress]);

  return (
    <View style={styles.pill} accessibilityRole="tablist" onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}>
      {ready && <Animated.View style={[styles.highlight, highlight]} />}
      {tabs.map((tab, i) => (
        <PillButton key={tab.key} tab={tab} progress={progress[i]!} openWidth={openWidth(tab)} padX={padX} />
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

function PillButton({ tab, progress, openWidth, padX }: {
  tab: PillTab;
  progress: Animated.Value;
  openWidth: number;
  padX: number;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors, size, nav } = useTheme().theme.kawal;
  const ref = useTutorialTarget<View>(tab.target);
  const Icon = tab.icon;
  const between = (from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  return (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={tab.onPress}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: tab.active }}
    >
      <Animated.View
        style={[
          styles.slot,
          { width: between(size.touch, openWidth), paddingLeft: between((size.touch - nav.idleIcon) / 2, padX) },
        ]}
      >
        <View>
          <Animated.View style={{ opacity: between(1, 0) }}>
            <Icon size={nav.idleIcon} strokeWidth={iconStroke(nav.idleIcon)} color={colors.textMuted} />
          </Animated.View>
          <Animated.View style={[styles.iconOver, { opacity: progress }]}>
            <Icon size={tab.activeSize} strokeWidth={iconStroke(tab.activeSize)} color={colors.onPrimary} />
          </Animated.View>
        </View>
        <Animated.Text style={[styles.label, styles.slotLabel, { opacity: progress }]} numberOfLines={1}>
          {tab.label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}
