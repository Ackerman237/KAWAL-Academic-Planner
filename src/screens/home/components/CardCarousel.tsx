import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import { createStyles } from '../homeCards.styles.ts';

interface CardCarouselProps {
  cards: { id: string; node: React.ReactNode }[];
  /** Tahan di kartu pertama, misalnya karena kelas sebentar lagi mulai. */
  hold: boolean;
}

/** Kartu geser yang berganti sendiri sampai disentuh; kembali ke kartu pertama tiap Beranda dibuka. */
export function CardCarousel({ cards, hold }: CardCarouselProps) {
  const styles = useThemedStyles(createStyles);
  const { home } = useTheme().theme.kawal;
  const reduceMotion = useReducedMotion();
  const motion = useMotion();
  const ref = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setTouched(false);
      setPage(0);
      ref.current?.scrollTo({ x: 0, animated: false });
      return () => setFocused(false);
    }, [])
  );

  const auto = focused && !touched && !hold && !reduceMotion && cards.length > 1 && width > 0;
  useEffect(() => {
    if (!auto) return undefined;
    const id = setTimeout(() => {
      const next = (page + 1) % cards.length;
      setPage(next);
      ref.current?.scrollTo({ x: next * width, animated: motion.enabled });
    }, home.cardAutoMs);
    return () => clearTimeout(id);
  }, [auto, page, width, cards.length, home.cardAutoMs, motion.enabled]);

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={styles.carousel} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        onTouchStart={() => setTouched(true)}
        onMomentumScrollEnd={settle}
      >
        {cards.map((card) => (
          <View key={card.id} style={[styles.page, { width }]}>
            {card.node}
          </View>
        ))}
      </ScrollView>
      {cards.length > 1 && (
        <View style={styles.dots} importantForAccessibility="no-hide-descendants">
          {cards.map((card, i) => (
            <View key={card.id} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}
