import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Pressable } from './KawalPressable.tsx';

export interface ScrollPillItem<K extends string> {
  key: K;
  label: string;
  a11yLabel?: string;
  /** Lencana angka; hanya tampil bila > 0. */
  count?: number;
}

export interface ScrollPillsProps<K extends string> {
  items: ScrollPillItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Jarak kiri-kanan isi deretan. Isi 0 bila induknya sudah punya padding sendiri. */
  inset?: number;
  style?: StyleProp<ViewStyle>;
  /** Pil dibuat sama lebar dan memenuhi lebar (untuk sedikit pil). */
  equal?: boolean;
  /** Pil melebar proporsional agar rata kiri-kanan memenuhi lebar tanpa memotong teks. */
  fill?: boolean;
}

const FADE_WIDTH = 28;
const EDGE_EPS = 4;

/**
 * Deretan pil terpisah yang bisa digeser kiri-kanan.
 * Di ujung yang masih punya isi tersembunyi, tepinya memudar (blur ringan)
 * sehingga pil yang terpotong terkesan melanjutkan, bukan terpotong kasar.
 */
export function ScrollPills<K extends string>({
  items,
  value,
  onChange,
  inset,
  style,
  equal,
  fill,
}: ScrollPillsProps<K>) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const [offsetX, setOffsetX] = useState(0);

  const overflow = contentW > viewW + EDGE_EPS;
  const showLeft = overflow && offsetX > EDGE_EPS;
  const showRight = overflow && offsetX < contentW - viewW - EDGE_EPS;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setOffsetX(e.nativeEvent.contentOffset.x);
  const onLayout = (e: LayoutChangeEvent) => setViewW(e.nativeEvent.layout.width);

  const fade = (side: 'left' | 'right') => (
    <View pointerEvents="none" style={[styles.fade, side === 'left' ? styles.fadeLeft : styles.fadeRight]}>
      <Svg width={FADE_WIDTH} height="100%">
        <Defs>
          <LinearGradient id={`fade-${side}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={THEME.colors.paper} stopOpacity={side === 'left' ? 1 : 0} />
            <Stop offset="1" stopColor={THEME.colors.paper} stopOpacity={side === 'left' ? 0 : 1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={FADE_WIDTH} height="100%" fill={`url(#fade-${side})`} />
      </Svg>
    </View>
  );

  return (
    <View style={[styles.wrapper, style]} onLayout={onLayout} accessibilityRole="tablist">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          (equal || fill) && { flexGrow: 1, paddingRight: THEME.spacing.lg },
          fill && { gap: 6 },
          inset !== undefined && { paddingLeft: inset, paddingRight: inset + (equal || fill ? 0 : 3) },
        ]}
        onContentSizeChange={(w) => setContentW(w)}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {items.map((item) => {
          const isActive = item.key === value;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.a11yLabel ?? item.label}
              style={[
                styles.pill,
                equal && styles.pillEqual,
                fill && styles.pillFill,
                isActive && styles.pillActive,
              ]}
            >
              <Text style={[styles.text, isActive && styles.textActive]} numberOfLines={1}>
                {item.label}
              </Text>
              {!!item.count && item.count > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.count}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      {showLeft && fade('left')}
      {showRight && fade('right')}
    </View>
  );
}

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    wrapper: {
      marginBottom: 8,
    },
    content: {
      paddingHorizontal: THEME.spacing.lg,
      paddingTop: 10,
      paddingBottom: 5,
      paddingRight: THEME.spacing.lg + 3,
      gap: 8,
      alignItems: 'center',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 7,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surface,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    pillEqual: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 8,
    },
    pillFill: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 10,
    },
    pillActive: {
      backgroundColor: THEME.colors.primary,
    },
    text: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 14,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    textActive: {
      color: THEME.colors.onPrimary,
      fontWeight: '800',
    },
    badge: {
      position: 'absolute',
      top: -9,
      right: -5,
      minWidth: 20,
      height: 20,
      paddingHorizontal: 5,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.coral,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 11,
      fontWeight: '800',
      color: THEME.colors.onCoral,
    },
    fade: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: FADE_WIDTH,
    },
    fadeLeft: { left: 0 },
    fadeRight: { right: 0 },
  });
