import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
} from 'react-native';
import { Minus, Plus, X } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation, isTactileEnabled } from '../../features/device/motion.ts';
import { formatMinutesToTime } from '../../domain/time.ts';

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

/**
 * Pemilih waktu Neo-Brutalist: tampilan besar HH:MM dengan edit angka langsung,
 * tombol tutup X, preset cepat, dan stepper jam/menit presisi.
 */
export const KawalTimePickerModal: React.FC<KawalTimePickerModalProps> = ({
  visible,
  value,
  onChange,
  onClose,
}) => {
  const { t } = useTranslation();
  const [tempMinutes, setTempMinutes] = useState(value);
  const [editingField, setEditingField] = useState<'hour' | 'minute' | null>(null);
  const [hourInputText, setHourInputText] = useState('');
  const [minuteInputText, setMinuteInputText] = useState('');

  // Sinkronkan nilai sementara saat modal dibuka
  useEffect(() => {
    if (visible) {
      setTempMinutes(value);
      setEditingField(null);
    }
  }, [visible, value]);

  if (!visible) return null;

  const hour = Math.floor(tempMinutes / 60);
  const minute = tempMinutes % 60;

  const setHour = (h: number) => {
    const safeH = ((h % 24) + 24) % 24;
    setTempMinutes(safeH * 60 + minute);
  };

  const setMinute = (m: number) => {
    const safeM = ((m % 60) + 60) % 60;
    setTempMinutes(hour * 60 + safeM);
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
        const clampedH = Math.min(23, Math.max(0, parsed));
        // Teks yang tampil ikut dibatasi, agar "80" tidak terlihat padahal tersimpan 23.
        setHourInputText(parsed > 23 ? String(clampedH) : cleaned);
        setTempMinutes(clampedH * 60 + (tempMinutes % 60));
        return;
      }
    }
    setHourInputText(cleaned);
  };

  const finishEditHour = (text?: string) => {
    const raw = typeof text === 'string' ? text : hourInputText;
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsed)) {
      const clampedH = Math.min(23, Math.max(0, parsed));
      setTempMinutes(clampedH * 60 + (tempMinutes % 60));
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
        const clampedM = Math.min(59, Math.max(0, parsed));
        setMinuteInputText(parsed > 59 ? String(clampedM) : cleaned);
        setTempMinutes(Math.floor(tempMinutes / 60) * 60 + clampedM);
        return;
      }
    }
    setMinuteInputText(cleaned);
  };

  const finishEditMinute = (text?: string) => {
    const raw = typeof text === 'string' ? text : minuteInputText;
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsed)) {
      const clampedM = Math.min(59, Math.max(0, parsed));
      setTempMinutes(Math.floor(tempMinutes / 60) * 60 + clampedM);
    }
    setEditingField(null);
  };

  const confirm = () => {
    let finalHour = Math.floor(tempMinutes / 60);
    let finalMinute = tempMinutes % 60;
    if (editingField === 'hour' && hourInputText.trim().length > 0) {
      const parsed = parseInt(hourInputText.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed)) finalHour = Math.min(23, Math.max(0, parsed));
    } else if (editingField === 'minute' && minuteInputText.trim().length > 0) {
      const parsed = parseInt(minuteInputText.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed)) finalMinute = Math.min(59, Math.max(0, parsed));
    }
    const finalMinutes = finalHour * 60 + finalMinute;
    onChange(finalMinutes);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdropTouch} onPress={onClose} accessibilityLabel={t('pickers.timeCloseA11y')} />
        <View style={styles.card}>
          {/* Header & tombol tutup X */}
          <View style={styles.topRow}>
            <Text style={styles.title}>{t('pickers.timeTitle')}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.timeCloseA11y')}
            >
              <X size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Tampilan besar HH : MM dengan kemampuan edit angka langsung */}
          <View style={styles.timeRow}>
            <Pressable
              style={({ pressed }) => [
                styles.stepperButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                setEditingField(null);
                setHour(hour - 1);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.hourMinusA11y')}
            >
              <Minus size={22} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>

            {/* Kotak Jam (Ketuk untuk mengetik langsung) */}
            {editingField === 'hour' ? (
              <TextInput
                style={[styles.timeBox, styles.timeBoxEditing]}
                value={hourInputText}
                onChangeText={handleHourTextChange}
                onBlur={() => finishEditHour()}
                onSubmitEditing={() => finishEditHour()}
                keyboardType="number-pad"
                maxLength={2}
                autoFocus
                selectTextOnFocus
              />
            ) : (
              <Pressable
                style={styles.timeBox}
                onPress={startEditHour}
                accessibilityRole="button"
                accessibilityLabel={t('pickers.hourTypeA11y')}
              >
                <Text style={styles.timeText}>{String(hour).padStart(2, '0')}</Text>
              </Pressable>
            )}

            <Text style={styles.timeSeparator}>:</Text>

            {/* Kotak Menit (Ketuk untuk mengetik langsung) */}
            {editingField === 'minute' ? (
              <TextInput
                style={[styles.timeBox, styles.timeBoxEditing]}
                value={minuteInputText}
                onChangeText={handleMinuteTextChange}
                onBlur={() => finishEditMinute()}
                onSubmitEditing={() => finishEditMinute()}
                keyboardType="number-pad"
                maxLength={2}
                autoFocus
                selectTextOnFocus
              />
            ) : (
              <Pressable
                style={styles.timeBox}
                onPress={startEditMinute}
                accessibilityRole="button"
                accessibilityLabel={t('pickers.minuteTypeA11y')}
              >
                <Text style={styles.timeText}>{String(minute).padStart(2, '0')}</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.stepperButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                setEditingField(null);
                setHour(hour + 1);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.hourPlusA11y')}
            >
              <Plus size={22} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Stepper menit */}
          <View style={styles.minuteRow}>
            <Pressable
              style={({ pressed }) => [
                styles.smallStepper,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                setEditingField(null);
                setMinute(minute - 5);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.minMinusA11y')}
            >
              <Minus size={13} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.smallStepperText}>5 mnt</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.smallStepper,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                setEditingField(null);
                setMinute(minute + 5);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.minPlusA11y')}
            >
              <Plus size={13} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.smallStepperText}>5 mnt</Text>
            </Pressable>
          </View>

          {/* Preset cepat */}
          <View style={styles.presetRow}>
            {PRESETS.map((p) => {
              const isActive = tempMinutes === p.minutes;
              return (
                <Pressable
                  key={p.labelKey}
                  style={[
                    styles.presetChip,
                    isActive && styles.presetChipActive,
                  ]}
                  onPress={() => {
                    setEditingField(null);
                    setTempMinutes(p.minutes);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('pickers.presetA11y', { label: t(p.labelKey), time: formatMinutesToTime(p.minutes) })}
                >
                  <Text
                    style={[
                      styles.presetLabel,
                      isActive && styles.presetLabelActive,
                    ]}
                  >
                    {t(p.labelKey)}
                  </Text>
                  <Text
                    style={[
                      styles.presetTime,
                      isActive && styles.presetLabelActive,
                    ]}
                  >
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
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.55),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.xl,
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: THEME.colors.paper,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 20,
    gap: 18,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.ink,
    letterSpacing: 0.5,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stepperButton: {
    width: 48,
    height: 48,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  timeBox: {
    minWidth: 80,
    height: 68,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  timeBoxEditing: {
    backgroundColor: THEME.colors.primary,
    color: THEME.colors.ink,
    textAlign: 'center',
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 40,
    fontWeight: '800',
  },
  timeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 40,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  timeSeparator: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 36,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  minuteRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  smallStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 6,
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
  smallStepperText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 6,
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
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.muted,
    textTransform: 'uppercase',
  },
  presetLabelActive: {
    color: THEME.colors.ink,
  },
  presetTime: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  confirmButton: {
    backgroundColor: THEME.colors.primary,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    paddingVertical: 15,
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
    color: THEME.colors.ink,
  },
});
