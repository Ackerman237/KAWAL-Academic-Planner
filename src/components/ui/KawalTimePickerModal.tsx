import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';
import { KawalDialog } from './KawalDialog.tsx';
import { clampHour, clampMinute, formatMinutesToTime } from '../../domain/time.ts';

export interface KawalTimePickerModalProps {
  visible: boolean;
  /** Nilai terpilih dalam menit dari tengah malam (0-1439). */
  value: number;
  onChange: (minutes: number) => void;
  onClose: () => void;
}

const PRESETS = [
  { labelKey: 'pickers.presetMorning', minutes: 8 * 60 },
  { labelKey: 'pickers.presetNoon', minutes: 13 * 60 },
  { labelKey: 'pickers.presetAfternoon', minutes: 16 * 60 },
  { labelKey: 'pickers.presetNight', minutes: 23 * 60 + 59 },
] as const;

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = 44;
const WHEEL_HEIGHT = ITEM_HEIGHT * 3;

/**
 * Pemilih waktu Neo-Brutalist: scroll wheel 2 kolom (Jam & Menit),
 * ketuk angka terpilih untuk ketik langsung, dan preset cepat.
 */
export const KawalTimePickerModal: React.FC<KawalTimePickerModalProps> = ({
  visible,
  value,
  onChange,
  onClose,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [tempMinutes, setTempMinutes] = useState(value);
  const [editingField, setEditingField] = useState<'hour' | 'minute' | null>(null);
  const [hourInputText, setHourInputText] = useState('');
  const [minuteInputText, setMinuteInputText] = useState('');

  const hourRef = useRef<ScrollView>(null);
  const minuteRef = useRef<ScrollView>(null);

  const scrollWheelsTo = (mins: number, animated: boolean) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    hourRef.current?.scrollTo({ y: h * ITEM_HEIGHT, animated });
    minuteRef.current?.scrollTo({ y: m * ITEM_HEIGHT, animated });
  };

  // Sinkronkan nilai sementara & posisi wheel saat modal dibuka
  useEffect(() => {
    if (visible) {
      setTempMinutes(value);
      setEditingField(null);
      const timer = setTimeout(() => scrollWheelsTo(value, false), 20);
      return () => clearTimeout(timer);
    }
  }, [visible, value]);

  if (!visible) return null;

  const hour = Math.floor(tempMinutes / 60);
  const minute = tempMinutes % 60;

  const handleWheelEnd = (kind: 'hour' | 'minute', e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    if (kind === 'hour') {
      const clampedH = clampHour(idx);
      setTempMinutes(clampedH * 60 + minute);
    } else {
      const clampedM = clampMinute(idx);
      setTempMinutes(hour * 60 + clampedM);
    }
  };

  const selectHour = (h: number) => {
    setEditingField(null);
    const clampedH = clampHour(h);
    setTempMinutes(clampedH * 60 + minute);
    hourRef.current?.scrollTo({ y: clampedH * ITEM_HEIGHT, animated: true });
  };

  const selectMinute = (m: number) => {
    setEditingField(null);
    const clampedM = clampMinute(m);
    setTempMinutes(hour * 60 + clampedM);
    minuteRef.current?.scrollTo({ y: clampedM * ITEM_HEIGHT, animated: true });
  };

  const startEditHour = () => {
    setHourInputText(String(hour).padStart(2, '0'));
    setEditingField('hour');
  };

  const handleHourTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
    if (cleaned.length > 0) {
      const parsed = parseInt(cleaned, 10);
      if (!isNaN(parsed)) {
        const clampedH = clampHour(parsed);
        setHourInputText(parsed > 23 ? String(clampedH) : cleaned);
        setTempMinutes(clampedH * 60 + minute);
        return;
      }
    }
    setHourInputText(cleaned);
  };

  const finishEditHour = (text?: string) => {
    const raw = typeof text === 'string' ? text : hourInputText;
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsed)) {
      const clampedH = clampHour(parsed);
      setTempMinutes(clampedH * 60 + minute);
      hourRef.current?.scrollTo({ y: clampedH * ITEM_HEIGHT, animated: false });
    }
    setEditingField(null);
  };

  const startEditMinute = () => {
    setMinuteInputText(String(minute).padStart(2, '0'));
    setEditingField('minute');
  };

  const handleMinuteTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
    if (cleaned.length > 0) {
      const parsed = parseInt(cleaned, 10);
      if (!isNaN(parsed)) {
        const clampedM = clampMinute(parsed);
        setMinuteInputText(parsed > 59 ? String(clampedM) : cleaned);
        setTempMinutes(hour * 60 + clampedM);
        return;
      }
    }
    setMinuteInputText(cleaned);
  };

  const finishEditMinute = (text?: string) => {
    const raw = typeof text === 'string' ? text : minuteInputText;
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsed)) {
      const clampedM = clampMinute(parsed);
      setTempMinutes(hour * 60 + clampedM);
      minuteRef.current?.scrollTo({ y: clampedM * ITEM_HEIGHT, animated: false });
    }
    setEditingField(null);
  };

  const confirm = () => {
    let finalHour = Math.floor(tempMinutes / 60);
    let finalMinute = tempMinutes % 60;
    if (editingField === 'hour' && hourInputText.trim().length > 0) {
      const parsed = parseInt(hourInputText.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed)) finalHour = clampHour(parsed);
    } else if (editingField === 'minute' && minuteInputText.trim().length > 0) {
      const parsed = parseInt(minuteInputText.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed)) finalMinute = clampMinute(parsed);
    }
    onChange(finalHour * 60 + finalMinute);
    onClose();
  };

  return (
    <KawalDialog
      visible={visible}
      onClose={onClose}
      title={t('pickers.timeTitle')}
      closeLabel={t('pickers.timeCloseA11y')}
    >
      {/* Scroll Wheel 2 Kolom (Jam : Menit) */}
      <View style={styles.wheelCard}>
        {/* Pita sorotan tengah */}
        <View pointerEvents="none" style={styles.centerHighlightBand} />

        <View style={styles.wheelColumns}>
          {/* Kolom Jam */}
          {editingField === 'hour' ? (
            <View style={styles.wheelEditWrap}>
              <TextInput
                style={styles.wheelEditInput}
                value={hourInputText}
                onChangeText={handleHourTextChange}
                onBlur={() => finishEditHour()}
                onSubmitEditing={() => finishEditHour()}
                keyboardType="number-pad"
                maxLength={2}
                autoFocus
                selectTextOnFocus
              />
            </View>
          ) : (
            <ScrollView
              ref={hourRef}
              style={styles.wheelScroll}
              contentContainerStyle={styles.wheelContent}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              onMomentumScrollEnd={(e) => handleWheelEnd('hour', e)}
              onScrollEndDrag={(e) => handleWheelEnd('hour', e)}
            >
              {HOURS.map((h) => {
                const active = h === hour;
                return (
                  <Pressable
                    key={h}
                    style={styles.wheelItem}
                    onPress={() => (active ? startEditHour() : selectHour(h))}
                    accessibilityRole="button"
                    accessibilityLabel={active ? t('pickers.hourTypeA11y') : undefined}
                  >
                    <Text style={[styles.wheelText, active && styles.wheelTextActive]}>
                      {String(h).padStart(2, '0')}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <Text style={styles.wheelColon}>:</Text>

          {/* Kolom Menit */}
          {editingField === 'minute' ? (
            <View style={styles.wheelEditWrap}>
              <TextInput
                style={styles.wheelEditInput}
                value={minuteInputText}
                onChangeText={handleMinuteTextChange}
                onBlur={() => finishEditMinute()}
                onSubmitEditing={() => finishEditMinute()}
                keyboardType="number-pad"
                maxLength={2}
                autoFocus
                selectTextOnFocus
              />
            </View>
          ) : (
            <ScrollView
              ref={minuteRef}
              style={styles.wheelScroll}
              contentContainerStyle={styles.wheelContent}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              onMomentumScrollEnd={(e) => handleWheelEnd('minute', e)}
              onScrollEndDrag={(e) => handleWheelEnd('minute', e)}
            >
              {MINUTES.map((m) => {
                const active = m === minute;
                return (
                  <Pressable
                    key={m}
                    style={styles.wheelItem}
                    onPress={() => (active ? startEditMinute() : selectMinute(m))}
                    accessibilityRole="button"
                    accessibilityLabel={active ? t('pickers.minuteTypeA11y') : undefined}
                  >
                    <Text style={[styles.wheelText, active && styles.wheelTextActive]}>
                      {String(m).padStart(2, '0')}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Preset cepat */}
      <View style={styles.presetRow}>
        {PRESETS.map((p) => {
          const isActive = tempMinutes === p.minutes;
          return (
            <Pressable
              key={p.labelKey}
              style={[styles.presetChip, isActive && styles.presetChipActive]}
              onPress={() => {
                setEditingField(null);
                setTempMinutes(p.minutes);
                scrollWheelsTo(p.minutes, true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.presetA11y', {
                label: t(p.labelKey),
                time: formatMinutesToTime(p.minutes),
              })}
            >
              <Text style={[styles.presetLabel, isActive && styles.presetLabelActive]}>
                {t(p.labelKey)}
              </Text>
              <Text style={[styles.presetTime, isActive && styles.presetLabelActive]}>
                {formatMinutesToTime(p.minutes)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tombol terapkan */}
      <Pressable
        style={({ pressed }) => [
          styles.confirmButton,
          pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
        ]}
        onPress={confirm}
        accessibilityRole="button"
        accessibilityLabel={t('pickers.applyA11y')}
      >
        <Text style={styles.confirmButtonText}>
          {t('pickers.pick', { time: formatMinutesToTime(tempMinutes) })}
        </Text>
      </Pressable>
    </KawalDialog>
  );
};

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    wheelCard: {
      height: WHEEL_HEIGHT,
      backgroundColor: THEME.colors.surfacePure,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.card,
      overflow: 'hidden',
      position: 'relative',
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    centerHighlightBand: {
      position: 'absolute',
      top: ITEM_HEIGHT,
      left: 0,
      right: 0,
      height: ITEM_HEIGHT,
      backgroundColor: THEME.colors.primary,
      borderTopWidth: 2,
      borderBottomWidth: 2,
      borderColor: THEME.colors.line,
    },
    wheelColumns: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
    },
    wheelScroll: {
      flex: 1,
      height: WHEEL_HEIGHT,
    },
    wheelContent: {
      paddingVertical: ITEM_HEIGHT,
    },
    wheelItem: {
      height: ITEM_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wheelText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 22,
      fontWeight: '700',
      color: THEME.colors.muted,
    },
    wheelTextActive: {
      fontSize: 28,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
    },
    wheelColon: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 26,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
      paddingHorizontal: 4,
    },
    wheelEditWrap: {
      flex: 1,
      height: WHEEL_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wheelEditInput: {
      width: 72,
      height: ITEM_HEIGHT,
      textAlign: 'center',
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 28,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
    },
    presetRow: {
      flexDirection: 'row',
      gap: 8,
    },
    presetChip: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surface,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 1.5, height: 1.5 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 1,
      boxShadow: THEME.shadows.badge.boxShadow,
    },
    presetChipActive: {
      backgroundColor: THEME.colors.primary,
    },
    presetLabel: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '700',
      color: THEME.colors.muted,
      textTransform: 'uppercase',
    },
    presetLabelActive: {
      color: THEME.colors.onPrimary,
    },
    presetTime: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    confirmButton: {
      backgroundColor: THEME.colors.primary,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.card,
      paddingVertical: 14,
      alignItems: 'center',
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    confirmButtonText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 16,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
    },
  });
