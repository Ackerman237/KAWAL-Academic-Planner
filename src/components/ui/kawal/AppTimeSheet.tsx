import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PixelRatio,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../KawalPressable.tsx';
import { AppSheet } from './AppSheet.tsx';
import { AppButton } from './AppButton.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { clampHour, clampMinute, getLocalTimezoneLabel } from '../../../domain/time.ts';

const pad = (n: number) => String(n).padStart(2, '0');

interface RowProps {
  index: number;
  label: string;
  height: number;
  selected: boolean;
  scrollY: Animated.Value;
  typeLabel: string;
  onPress: (index: number) => void;
}

/** Ukuran dan warna angka mengikuti jarak ke tengah, dihitung di sisi native selagi roda bergerak. */
const Row = React.memo<RowProps>(({ index, label, height, selected, scrollY, typeLabel, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const { wheel } = useTheme().theme.kawal.form;
  const animation = useMemo(() => {
    const inputRange = [-2, -1, 0, 1, 2].map((step) => (index + step) * height);
    const interpolate = (outputRange: number[]) => scrollY.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
    const near = wheel.near / wheel.current;
    const far = wheel.far / wheel.current;
    return {
      scale: interpolate([far, near, 1, near, far]),
      strong: interpolate([0, 0, 1, 0, 0]),
      muted: interpolate([1, 1, 0, 1, 1]),
    };
  }, [index, height, scrollY, wheel]);

  return (
    <Pressable
      silent
      style={[styles.row, { height }]}
      accessibilityRole="button"
      accessibilityLabel={selected ? `${typeLabel} ${label}` : label}
      onPress={() => onPress(index)}
    >
      <Animated.View style={{ transform: [{ scale: animation.scale }] }}>
        <Animated.Text style={[styles.number, { opacity: animation.muted }]}>{label}</Animated.Text>
        <Animated.Text style={[styles.number, styles.numberStrong, { opacity: animation.strong }]}>{label}</Animated.Text>
      </Animated.View>
    </Pressable>
  );
});

interface WheelProps {
  value: number;
  count: number;
  onChange: (value: number) => void;
  typeLabel: string;
}

/** Roda lima baris yang berputar (00 setelah angka terakhir); angka tengah bisa diketuk untuk diketik. */
const Wheel: React.FC<WheelProps> = ({ value, count, onChange, typeLabel }) => {
  const styles = useThemedStyles(createStyles);
  const { wheel } = useTheme().theme.kawal.form;
  const ref = useRef<ScrollView>(null);
  const [typing, setTyping] = useState<string | null>(null);

  // Tinggi baris dan titik henti dihitung dalam piksel utuh: kalau tidak, magnetnya meleset
  // makin jauh pada kerapatan layar yang tidak bulat.
  const density = PixelRatio.get();
  const rowPx = Math.round(wheel.row * density);
  const height = rowPx / density;
  const offsets = useMemo(
    () => Array.from({ length: count * 3 }, (_, i) => (i * rowPx + 0.5) / density),
    [count, rowPx, density]
  );

  // Daftar ditulis tiga kali; posisi diam selalu dikembalikan ke salinan tengah.
  const scrollTo = (n: number, animated: boolean) => ref.current?.scrollTo({ y: (count + n) * height, animated });
  const [scrollY] = useState(() => new Animated.Value((count + value) * height));
  const onScroll = useMemo(
    () => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }),
    [scrollY]
  );

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / height);
    const next = ((index % count) + count) % count;
    if (index < count || index >= count * 2) scrollTo(next, false);
    if (next !== value) onChange(next);
  };

  const press = useRef<(index: number) => void>(() => {});
  press.current = (index) => {
    const n = index % count;
    if (n === value) {
      setTyping(pad(n));
      return;
    }
    onChange(n);
    ref.current?.scrollTo({ y: index * height, animated: true });
  };
  const onPress = useCallback((index: number) => press.current(index), []);

  return (
    <View style={styles.column}>
      <View pointerEvents="none" style={styles.band} />
      <Animated.ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        snapToOffsets={offsets}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onLayout={() => scrollTo(value, false)}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
        }}
        contentContainerStyle={styles.wheelContent}
      >
        {Array.from({ length: count * 3 }, (_, index) => (
          <Row
            key={index}
            index={index}
            label={pad(index % count)}
            height={height}
            selected={index % count === value}
            scrollY={scrollY}
            typeLabel={typeLabel}
            onPress={onPress}
          />
        ))}
      </Animated.ScrollView>
      {typing !== null && (
        <TextInput
          style={styles.input}
          value={typing}
          onChangeText={(text) => {
            const digits = text.replace(/[^0-9]/g, '').slice(0, 2);
            setTyping(digits);
            if (digits !== '') onChange(Math.min(count - 1, Number(digits)));
          }}
          onBlur={() => {
            setTyping(null);
            scrollTo(value, false);
          }}
          keyboardType="number-pad"
          maxLength={2}
          autoFocus
          selectTextOnFocus
          accessibilityLabel={typeLabel}
        />
      )}
    </View>
  );
};

export interface AppTimeSheetProps {
  visible: boolean;
  /** Menit sejak tengah malam. */
  value: number;
  onChange: (minutes: number) => void;
  onClose: () => void;
}

/** Lembar "Pilih jam" (16:1725). */
export const AppTimeSheet: React.FC<AppTimeSheetProps> = ({ visible, value, onChange, onClose }) => {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [picked, setPicked] = useState(value);

  useEffect(() => {
    if (visible) setPicked(value);
  }, [visible, value]);

  const hour = Math.floor(picked / 60);
  const minute = picked % 60;

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('pickers.timeCloseA11y')}
      title={t('timeSheet.title')}
      headerRight={<Text style={styles.zone}>{getLocalTimezoneLabel()}</Text>}
      footer={
        <>
          <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={onClose} style={styles.button} />
          <AppButton
            title={t('timeSheet.pick')}
            size="md"
            onPress={() => {
              onChange(picked);
              onClose();
            }}
            style={styles.button}
          />
        </>
      }
    >
      <View style={styles.wheels}>
        <Wheel value={hour} count={24} onChange={(h) => setPicked(clampHour(h) * 60 + minute)} typeLabel={t('pickers.hourTypeA11y')} />
        <Text style={styles.colon}>:</Text>
        <Wheel value={minute} count={60} onChange={(m) => setPicked(hour * 60 + clampMinute(m))} typeLabel={t('pickers.minuteTypeA11y')} />
      </View>
    </AppSheet>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { wheel } = kawal.form;
  // Dua baris di atas dan bawah baris tengah yang lebih tinggi.
  const height = wheel.row * 4 + wheel.selected;
  return StyleSheet.create({
    button: { flex: 1 },
    zone: { ...kawal.text.bodySmall, color: kawal.colors.textMuted },
    wheels: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: kawal.space.s8 },
    column: { width: wheel.width, height },
    wheelContent: { paddingVertical: (height - wheel.row) / 2 },
    band: {
      position: 'absolute',
      top: (height - wheel.selected) / 2,
      left: 0,
      right: 0,
      height: wheel.selected,
      borderRadius: kawal.radius.field,
      backgroundColor: kawal.colors.primarySoft,
    },
    row: { alignItems: 'center', justifyContent: 'center' },
    number: {
      fontFamily: kawal.fonts.title,
      fontSize: wheel.current,
      color: kawal.colors.textMuted,
      textAlign: 'center',
    },
    numberStrong: { position: 'absolute', left: 0, right: 0, color: kawal.colors.text },
    input: {
      position: 'absolute',
      top: (height - wheel.selected) / 2,
      left: 0,
      right: 0,
      height: wheel.selected,
      borderRadius: kawal.radius.field,
      backgroundColor: kawal.colors.primarySoft,
      textAlign: 'center',
      padding: 0,
      fontFamily: kawal.fonts.title,
      fontSize: wheel.current,
      color: kawal.colors.text,
    },
    colon: { fontFamily: kawal.fonts.title, fontSize: wheel.current, color: kawal.colors.text },
  });
};
