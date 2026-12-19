import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bell, AlarmClock, Plus, X, ChevronUp } from 'lucide-react-native';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { Pressable } from './KawalPressable.tsx';
import { Input } from './Input.tsx';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import {
  REMINDER_PRESET_OFFSETS,
  REMINDER_UNITS,
  MAX_REMINDERS_PER_TARGET,
  addReminderSpec,
  customToOffsetMin,
  decomposeOffset,
  removeReminderSpec,
  setReminderSpecChannel,
  type ReminderSpec,
  type ReminderUnit,
} from '../../domain/reminderOffsets.ts';

export interface ReminderPickerProps {
  value: ReminderSpec[];
  onChange: (next: ReminderSpec[]) => void;
  /** Tampilkan pilihan Notif/Alarm per pengingat. Bila false, semua Notifikasi. */
  allowAlarm?: boolean;
}

const UNIT_LABEL_KEY: Record<ReminderUnit, string> = {
  MINUTE: 'reminderPicker.unitMinute',
  HOUR: 'reminderPicker.unitHour',
  DAY: 'reminderPicker.unitDay',
  WEEK: 'reminderPicker.unitWeek',
};

const FULL_LABEL_KEY: Record<ReminderUnit, string> = {
  MINUTE: 'reminderPicker.minBefore',
  HOUR: 'reminderPicker.hourBefore',
  DAY: 'reminderPicker.dayBefore',
  WEEK: 'reminderPicker.weekBefore',
};

const CHIP_LABEL_KEY: Record<ReminderUnit, string> = {
  MINUTE: 'reminderPicker.chipMin',
  HOUR: 'reminderPicker.chipHour',
  DAY: 'reminderPicker.chipDay',
  WEEK: 'reminderPicker.chipWeek',
};

/**
 * Pemilih pengingat berlapis: pilih banyak waktu (preset atau kustom),
 * tiap pengingat punya kanal Notif/Alarm sendiri.
 */
export const ReminderPicker: React.FC<ReminderPickerProps> = ({
  value,
  onChange,
  allowAlarm = true,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customUnit, setCustomUnit] = useState<ReminderUnit>('HOUR');
  const [message, setMessage] = useState<string | null>(null);

  const fullLabel = (offsetMin: number): string => {
    if (offsetMin === 0) return t('reminderPicker.atTime');
    const { amount, unit } = decomposeOffset(offsetMin);
    return t(FULL_LABEL_KEY[unit], { n: amount });
  };

  const chipLabel = (offsetMin: number): string => {
    if (offsetMin === 0) return t('reminderPicker.atTime');
    const { amount, unit } = decomposeOffset(offsetMin);
    return t(CHIP_LABEL_KEY[unit], { n: amount });
  };

  const isSelected = (offsetMin: number) => value.some((s) => s.offsetMin === offsetMin);

  const togglePreset = (offsetMin: number) => {
    setMessage(null);
    if (isSelected(offsetMin)) {
      onChange(removeReminderSpec(value, offsetMin));
      return;
    }
    const next = addReminderSpec(value, { offsetMin, channel: 'NOTIFICATION' });
    if (!next) {
      setMessage(t('reminderPicker.maxReached', { max: MAX_REMINDERS_PER_TARGET }));
      return;
    }
    onChange(next);
  };

  const submitCustom = () => {
    const offsetMin = customToOffsetMin(Number(customAmount), customUnit);
    if (offsetMin === null) {
      setMessage(t('reminderPicker.invalid'));
      return;
    }
    if (isSelected(offsetMin)) {
      setCustomOpen(false);
      setCustomAmount('');
      setMessage(null);
      return;
    }
    const next = addReminderSpec(value, { offsetMin, channel: 'NOTIFICATION' });
    if (!next) {
      setMessage(t('reminderPicker.maxReached', { max: MAX_REMINDERS_PER_TARGET }));
      return;
    }
    onChange(next);
    setCustomOpen(false);
    setCustomAmount('');
    setMessage(null);
  };

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.title}>{t('reminderPicker.title')}</Text>
        </View>
        <Pressable
          style={[styles.toggleBtn, presetsOpen && styles.toggleBtnActive]}
          onPress={() => {
            layoutAnimateNext();
            setMessage(null);
            setPresetsOpen((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityState={{ expanded: presetsOpen }}
        >
          {presetsOpen ? (
            <ChevronUp size={14} color={THEME.colors.onPrimary} strokeWidth={2.5} />
          ) : (
            <Plus size={14} color={THEME.colors.ink} strokeWidth={2.5} />
          )}
          <Text style={[styles.toggleBtnText, presetsOpen && styles.toggleBtnTextActive]}>
            {t('reminderPicker.customAdd')}
          </Text>
        </Pressable>
      </View>

      {presetsOpen && (
        <View style={styles.chipsRow}>
          {REMINDER_PRESET_OFFSETS.map((offsetMin) => {
            const active = isSelected(offsetMin);
            return (
              <Pressable
                key={offsetMin}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => togglePreset(offsetMin)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t('reminderPicker.pickA11y', { name: fullLabel(offsetMin) })}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {chipLabel(offsetMin)}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            style={[styles.chip, customOpen && styles.chipActive]}
            onPress={() => {
              setMessage(null);
              setCustomOpen((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: customOpen }}
          >
            <Plus size={12} color={customOpen ? THEME.colors.onPrimary : THEME.colors.ink} strokeWidth={3} />
            <Text style={[styles.chipText, customOpen && styles.chipTextActive]}>
              {t('reminderPicker.custom')}
            </Text>
          </Pressable>
        </View>
      )}

      {presetsOpen && customOpen && (
        <View style={styles.customBox}>
          <View style={styles.customRow}>
            <Input
              value={customAmount}
              onChangeText={(text) => setCustomAmount(text.replace(/[^0-9]/g, '').slice(0, 3))}
              placeholder="0"
              keyboardType="number-pad"
              maxLength={3}
              containerStyle={styles.customInput}
              accessibilityLabel={t('reminderPicker.customAmountLabel')}
            />
            <Pressable
              style={styles.addBtn}
              onPress={submitCustom}
              accessibilityRole="button"
              accessibilityLabel={t('reminderPicker.customAdd')}
            >
              <Text style={styles.addBtnText}>{t('reminderPicker.customAdd')}</Text>
            </Pressable>
          </View>
          <View style={styles.chipsRow}>
            {REMINDER_UNITS.map((unit) => {
              const active = customUnit === unit;
              return (
                <Pressable
                  key={unit}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCustomUnit(unit)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {t(UNIT_LABEL_KEY[unit])}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {message && <Text style={styles.message}>{message}</Text>}

      {value.length === 0 ? (
        <Text style={styles.emptyText}>{t('reminderPicker.empty')}</Text>
      ) : (
        <View style={styles.list}>
          {value.map((spec) => (
            <View key={spec.offsetMin} style={styles.row}>
              {spec.channel === 'ALARM' ? (
                <AlarmClock size={16} color={THEME.colors.coralInk} strokeWidth={2.5} />
              ) : (
                <Bell size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              )}
              <Text style={styles.rowLabel} numberOfLines={1}>
                {fullLabel(spec.offsetMin)}
              </Text>
              {allowAlarm && (
                <View style={styles.segment}>
                  {(['NOTIFICATION', 'ALARM'] as const).map((channel) => {
                    const active = spec.channel === channel;
                    return (
                      <Pressable
                        key={channel}
                        style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                        onPress={() => onChange(setReminderSpecChannel(value, spec.offsetMin, channel))}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                          {channel === 'ALARM' ? t('reminderPicker.alarm') : t('reminderPicker.notif')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <Pressable
                style={styles.removeBtn}
                onPress={() => onChange(removeReminderSpec(value, spec.offsetMin))}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('reminderPicker.remove', { name: fullLabel(spec.offsetMin) })}
              >
                <X size={14} color={THEME.colors.ink} strokeWidth={3} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    box: {
      padding: 14,
      backgroundColor: THEME.colors.surface,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      borderRadius: 8,
      gap: 12,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: 1.5,
      borderBottomColor: THEME.colors.line,
      paddingBottom: 8,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    toggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surfacePure,
    },
    toggleBtnActive: {
      backgroundColor: THEME.colors.primary,
    },
    toggleBtnText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 11,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    toggleBtnTextActive: {
      color: THEME.colors.onPrimary,
    },
    title: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '700',
      color: THEME.colors.ink,
      textTransform: 'uppercase',
    },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    chip: {
      flexGrow: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      backgroundColor: THEME.colors.surface,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 6,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 1.5, height: 1.5 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 1,
      boxShadow: THEME.shadows.badge.boxShadow,
    },
    chipActive: {
      backgroundColor: THEME.colors.primary,
    },
    chipText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 11,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    chipTextActive: {
      color: THEME.colors.onPrimary,
      fontWeight: '800',
    },
    customBox: {
      gap: 8,
      padding: 10,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 6,
      backgroundColor: THEME.colors.surfacePure,
    },
    customRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    customInput: {
      flex: 1,
      height: 40,
    },
    addBtn: {
      height: 40,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: THEME.colors.primary,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 6,
    },
    addBtnText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
    },
    message: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      fontWeight: '600',
      color: THEME.colors.coralInk,
    },
    emptyText: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      color: THEME.colors.mutedStrong,
    },
    list: {
      gap: 8,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 6,
      paddingHorizontal: 8,
      backgroundColor: THEME.colors.surfacePure,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 6,
    },
    rowLabel: {
      flex: 1,
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    segment: {
      flexDirection: 'row',
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 6,
      padding: 2,
      backgroundColor: THEME.colors.paper,
    },
    segmentBtn: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 4,
    },
    segmentBtnActive: {
      backgroundColor: THEME.colors.primary,
    },
    segmentText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    segmentTextActive: {
      color: THEME.colors.onPrimary,
    },
    removeBtn: {
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: 4,
      backgroundColor: THEME.colors.surface,
    },
  });
