import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, type NativeSyntheticEvent, type NativeScrollEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../KawalPressable.tsx';
import { AppSheet } from './AppSheet.tsx';
import { AppButton } from './AppButton.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { clampHour, clampMinute, getLocalTimezoneLabel } from '../../../domain/time.ts';

const pad = (n: number) => String(n).padStart(2, '0');

interface WheelProps {
  value: number;
  count: number;
  onChange: (value: number) => void;
  typeLabel: string;
}

/** Roda lima baris yang berputar (00 setelah angka terakhir); angka tengah bisa diketuk untuk diketik. */
const Wheel: React.FC<WheelProps> = ({ value, count, onChange, typeLabel }) => {
  const styles = useThemedStyles(createStyles);
  const ref = useRef<ScrollView>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const rowRef = useRef(0);

  // Daftar ditulis tiga kali; posisi diam selalu dikembalikan ke salinan tengah.
  const scrollTo = (n: number, animated: boolean) => ref.current?.scrollTo({ y: (count + n) * rowRef.current, animated });

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / rowRef.current);
    const next = ((index % count) + count) % count;
    if (index < count || index >= count * 2) scrollTo(next, false);
    if (next !== value) onChange(next);
  };

  return (
    <View style={styles.column}>
      <View pointerEvents="none" style={styles.band} />
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={styles.row.height}
        decelerationRate="fast"
        onLayout={() => {
          rowRef.current = styles.row.height;
          scrollTo(value, false);
        }}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => {
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
        }}
        contentContainerStyle={styles.wheelContent}
      >
        {Array.from({ length: count * 3 }, (_, index) => {
          const n = index % count;
          const distance = Math.min(Math.abs(n - value), count - Math.abs(n - value));
          return (
            <Pressable
              key={index}
              silent
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel={distance === 0 ? `${typeLabel} ${pad(n)}` : pad(n)}
              onPress={() => {
                if (distance === 0) {
                  setTyping(pad(n));
                  return;
                }
                onChange(n);
                scrollTo(n, true);
              }}
            >
              <Text style={[styles.far, distance === 1 && styles.near, distance === 0 && styles.current]}>{pad(n)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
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
    row: { height: wheel.row, alignItems: 'center', justifyContent: 'center' },
    far: { fontFamily: kawal.fonts.title, fontSize: wheel.far, color: kawal.colors.textMuted },
    near: { fontSize: wheel.near },
    current: { fontSize: wheel.current, color: kawal.colors.text },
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
