import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../theme/ThemeProvider.tsx';
import { monthFold } from '../../domain/agenda.ts';
import { useMotion } from '../../features/device/useMotion.ts';

/**
 * Perilaku gulir Kalender: tinggi kalender mengikuti posisi gulir agenda. Gulir sejauh `range`
 * menyusutkannya jadi satu minggu, dan kembali ke paling atas membukanya lagi. Dilepas di tengah
 * jalan, ia meneruskan ke keadaan terdekat.
 */
export function useCalendarGestures(weekCount: number, selectedWeek: number) {
  const { calendar, space } = useTheme().theme.kawal;
  const motion = useMotion();
  const scrollRef = useRef<ScrollView>(null);
  const [scrollY] = useState(() => new Animated.Value(0));
  const offset = useRef(0);
  const [collapsed, setCollapsed] = useState(false);
  const [viewport, setViewport] = useState(0);

  const fold = useMemo(
    () => monthFold(weekCount, selectedWeek, { day: calendar.dayHeight, gap: space.s8, handle: calendar.handleHeight }),
    [weekCount, selectedWeek, calendar, space]
  );
  const { range } = fold;

  const scrollTo = useCallback((y: number, animated: boolean) => scrollRef.current?.scrollTo({ y, animated }), []);
  const expand = useCallback(() => scrollTo(0, motion.enabled), [scrollTo, motion]);

  // Setiap kali masuk Kalender, sebulan penuh terlihat lagi.
  useFocusEffect(
    useCallback(() => {
      scrollTo(0, false);
    }, [scrollTo])
  );

  // Jumlah minggu tiap bulan berbeda: yang sedang menyusut tetap menyusut.
  const lastRange = useRef(range);
  useLayoutEffect(() => {
    const before = lastRange.current;
    lastRange.current = range;
    if (before === range || offset.current < before) return;
    const y = offset.current + range - before;
    offset.current = y;
    scrollY.setValue(y);
    scrollTo(y, false);
  }, [range, scrollTo, scrollY]);

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          offset.current = e.nativeEvent.contentOffset.y;
          setCollapsed(offset.current >= range / 2);
        },
      }),
    [scrollY, range]
  );

  const pullFrom = useRef(0);
  const onPull = (dy: number, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') pullFrom.current = Math.min(range, offset.current);
    const y = Math.min(range, Math.max(0, pullFrom.current - dy));
    if (phase === 'move') scrollTo(y, false);
    // Seperempat jalan sudah cukup untuk meneruskan ke arah tarikan.
    if (phase === 'end') scrollTo(y > range * (dy < 0 ? 0.25 : 0.75) ? range : 0, motion.enabled);
  };

  return {
    collapsed,
    expand,
    monthProps: { collapsed, fold, scrollY, onPull },
    scrollProps: {
      ref: scrollRef,
      onScroll,
      scrollEventThrottle: 16,
      snapToOffsets: [0, range],
      snapToEnd: false,
      onLayout: (e: LayoutChangeEvent) => setViewport(e.nativeEvent.layout.height),
      // Ruang untuk kalender yang terbuka; isi sependek apa pun tetap bisa digulir sampai menyusut.
      contentContainerStyle: { paddingTop: range, minHeight: viewport + range },
    },
  };
}
