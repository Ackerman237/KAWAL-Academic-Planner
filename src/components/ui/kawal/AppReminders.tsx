import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import { AppSheet } from './AppSheet.tsx';
import { AppButton } from './AppButton.tsx';
import { AppChip } from './AppChip.tsx';
import { AppStepper } from './AppStepper.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  MAX_REMINDERS_PER_TARGET,
  REMINDER_UNITS,
  addReminderSpec,
  customToOffsetMin,
  decomposeOffset,
  removeReminderSpec,
  setReminderSpecChannel,
  type ReminderSpec,
  type ReminderUnit,
} from '../../../domain/reminderOffsets.ts';
import type { ReminderChannel } from '../../../domain/types.ts';

// Pilihan cepat di form (16:1632) dan di lembar (34:2613).
const FIELD_OFFSETS = [1440, 180, 30];
const SHEET_ROWS = [
  [0, 10, 30],
  [60, 1440, 10080],
];
const CHANNELS: ReminderChannel[] = ['NOTIFICATION', 'ALARM'];
const UNIT_KEY: Record<ReminderUnit, string> = { MINUTE: 'Minute', HOUR: 'Hour', DAY: 'Day', WEEK: 'Week' };

function useReminderLabels() {
  const { t } = useTranslation();
  const label = (offsetMin: number, form: 'short' | 'full') => {
    if (offsetMin === 0) return t('reminderPicker.atTime');
    const { amount, unit } = decomposeOffset(offsetMin);
    const key = form === 'full' ? `reminderPicker.${UNIT_KEY[unit].toLowerCase().replace('minute', 'min')}Before` : `reminderSheet.short${UNIT_KEY[unit]}`;
    return t(key, { n: amount });
  };
  const channel = (value: ReminderChannel) => t(value === 'ALARM' ? 'reminderPicker.alarm' : 'reminderPicker.notif');
  return { label, channel };
}

interface ReminderProps {
  value: ReminderSpec[];
  onChange: (next: ReminderSpec[]) => void;
  /** Sembunyikan pilihan alarm (aktivitas pribadi hanya memakai notifikasi). */
  notifyOnly?: boolean;
}

/** Tambah atau buang satu jarak waktu; `null` kalau sudah penuh. */
function toggleOffset(value: ReminderSpec[], offsetMin: number, channel: ReminderChannel): ReminderSpec[] | null {
  if (value.some((s) => s.offsetMin === offsetMin)) return removeReminderSpec(value, offsetMin);
  return addReminderSpec(value, { offsetMin, channel });
}

/** Bidang "Pengingat" di form (16:1624). */
export const AppReminderField: React.FC<ReminderProps> = ({ value, onChange, notifyOnly }) => {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { label, channel: channelLabel } = useReminderLabels();
  const [sheetOpen, setSheetOpen] = useState(false);
  // Jenis untuk pengingat baru saat belum ada satu pun yang dipilih.
  const [fallback, setFallback] = useState<ReminderChannel>('NOTIFICATION');

  // Sakelar hanya menyala kalau semua pengingat sejenis; kalau campur, keduanya mati.
  const active = value.length === 0 ? fallback : value.every((s) => s.channel === value[0]!.channel) ? value[0]!.channel : null;
  const offsets = [...FIELD_OFFSETS, ...value.map((s) => s.offsetMin).filter((o) => !FIELD_OFFSETS.includes(o))];

  return (
    <View style={styles.field}>
      <View style={styles.fieldHeader}>
        <Text style={styles.fieldLabel}>{t('reminderPicker.title')}</Text>
        {!notifyOnly && <View style={styles.segment}>
          {CHANNELS.map((option) => (
            <Pressable
              key={option}
              onPress={() => {
                setFallback(option);
                onChange(value.map((s) => ({ ...s, channel: option })));
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active === option }}
              style={[styles.segmentItem, active === option && styles.segmentOn]}
            >
              <Text style={[styles.segmentText, active === option && styles.onPrimary]}>{channelLabel(option)}</Text>
            </Pressable>
          ))}
        </View>}
      </View>

      <View style={styles.wrap}>
        {offsets.map((offsetMin) => (
          <AppChip
            key={offsetMin}
            label={label(offsetMin, 'full')}
            selected={value.some((s) => s.offsetMin === offsetMin)}
            onPress={() => {
              const next = toggleOffset(value, offsetMin, active ?? fallback);
              if (next) onChange(next);
              else setSheetOpen(true);
            }}
            style={styles.half}
          />
        ))}
        <AppChip label={t('reminderSheet.custom')} selected={false} onPress={() => setSheetOpen(true)} style={styles.half} />
      </View>

      <AppReminderSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} value={value} onChange={onChange} notifyOnly={notifyOnly} />
    </View>
  );
};

/** Lembar "Pengingat" (26:11219). Pilihan langsung tersimpan ke form. */
const AppReminderSheet: React.FC<ReminderProps & { visible: boolean; onClose: () => void }> = ({
  visible,
  onClose,
  value,
  onChange,
  notifyOnly,
}) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();
  const { label, channel: channelLabel } = useReminderLabels();
  const [amount, setAmount] = useState(2);
  const [unit, setUnit] = useState<ReminderUnit>('HOUR');
  const [message, setMessage] = useState<string | null>(null);

  const full = t('reminderPicker.maxReached', { max: MAX_REMINDERS_PER_TARGET });

  const apply = (next: ReminderSpec[] | null) => {
    setMessage(next ? null : full);
    if (next) onChange(next);
  };

  const addCustom = () => {
    const offsetMin = customToOffsetMin(amount, unit);
    if (offsetMin === null) {
      setMessage(t('reminderPicker.invalid'));
      return;
    }
    if (value.some((s) => s.offsetMin === offsetMin)) return;
    apply(addReminderSpec(value, { offsetMin, channel: 'NOTIFICATION' }));
  };

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('reminderSheet.closeA11y')}
      title={t('reminderPicker.title')}
      headerRight={
        <Pressable style={styles.close} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('reminderSheet.closeA11y')}>
          <X size={form.reminder.remove} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      }
      footer={<AppButton title={t('reminderSheet.done')} onPress={onClose} style={styles.done} />}
    >
      <Text style={styles.count}>{t('reminderSheet.count', { n: value.length, max: MAX_REMINDERS_PER_TARGET })}</Text>

      <View style={styles.presets}>
        {SHEET_ROWS.map((row) => (
          <View key={row[0]} style={styles.presetRow}>
            {row.map((offsetMin) => {
              const selected = value.some((s) => s.offsetMin === offsetMin);
              return (
                <Pressable
                  key={offsetMin}
                  onPress={() => apply(toggleOffset(value, offsetMin, 'NOTIFICATION'))}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[styles.preset, selected && styles.presetOn]}
                >
                  <Text style={[styles.presetText, selected && styles.onPrimary]}>{label(offsetMin, 'short')}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.custom}>
        <Text style={styles.customTitle}>{t('reminderSheet.customTitle')}</Text>
        <AppStepper
          value={amount}
          min={1}
          max={999}
          onChange={setAmount}
          lessLabel={t('reminderSheet.lessA11y')}
          moreLabel={t('reminderSheet.moreA11y')}
          valueLabel={t('reminderPicker.customAmountLabel')}
          suffix={t('reminderSheet.beforeDue')}
        />
        <View style={styles.units}>
          {REMINDER_UNITS.map((option) => (
            <Pressable
              key={option}
              onPress={() => setUnit(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: unit === option }}
              style={[styles.unit, unit === option && styles.unitOn]}
            >
              <Text style={[styles.unitText, unit === option && styles.unitTextOn]}>{t(`reminderPicker.unit${UNIT_KEY[option]}`)}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.add} onPress={addCustom} accessibilityRole="button">
          <Text style={styles.addText}>{t('reminderPicker.customAdd')}</Text>
        </Pressable>
      </View>

      {message !== null && <Text style={styles.message}>{message}</Text>}

      {value.length === 0 ? (
        <Text style={styles.count}>{t('reminderPicker.empty')}</Text>
      ) : (
        <View style={styles.list}>
          <Text style={styles.listTitle}>{t('reminderSheet.chosen', { n: value.length })}</Text>
          {value.map((spec) => (
            <View key={spec.offsetMin} style={styles.row}>
              <Text style={styles.rowLabel} numberOfLines={1}>{label(spec.offsetMin, 'full')}</Text>
              {!notifyOnly && CHANNELS.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => onChange(setReminderSpecChannel(value, spec.offsetMin, option))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: spec.channel === option }}
                  style={[styles.pill, spec.channel === option && styles.pillOn]}
                >
                  <Text style={[styles.pillText, spec.channel === option && styles.onPrimary]}>{channelLabel(option)}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => apply(removeReminderSpec(value, spec.offsetMin))}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t('reminderPicker.remove', { name: label(spec.offsetMin, 'full') })}
              >
                <X size={form.reminder.remove} color={colors.textMuted} strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </AppSheet>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { form, colors, radius, border } = kawal;
  const boxed = { borderWidth: border.thin, borderColor: colors.line, backgroundColor: colors.surface };
  const centered = { alignItems: 'center' as const, justifyContent: 'center' as const };
  return StyleSheet.create({
    field: { gap: kawal.space.s12 },
    fieldHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    fieldLabel: { ...kawal.text.fieldLabel, color: colors.textMuted },
    segment: {
      flexDirection: 'row',
      gap: form.segmentGap,
      padding: form.segmentPad,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceSunken,
    },
    segmentItem: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill },
    segmentOn: { backgroundColor: colors.primary },
    segmentText: { ...kawal.text.chip, color: colors.textMuted },
    onPrimary: { color: colors.onPrimary },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: form.chipGap },
    half: { flexBasis: '45%', flexGrow: 1 },
    close: { width: 32, height: 32, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken, ...centered },
    done: { flex: 1 },
    count: { ...kawal.text.bodySmall, color: colors.textMuted },
    presets: { gap: form.chipGap },
    presetRow: { flexDirection: 'row', gap: 7 },
    preset: { flex: 1, height: form.reminder.presetHeight, borderRadius: radius.tile, ...boxed, ...centered },
    presetOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    presetText: { ...kawal.text.chip, color: colors.text },
    custom: {
      gap: 10,
      padding: form.pickerPadding,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.bg,
    },
    customTitle: { ...kawal.text.fieldLabel, color: colors.text },
    units: { flexDirection: 'row', padding: form.segmentPad, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken },
    unit: { flex: 1, height: form.reminder.unitHeight, borderRadius: radius.pill, ...centered },
    unitOn: { backgroundColor: colors.surface },
    unitText: { ...kawal.text.chip, color: colors.textMuted },
    unitTextOn: { color: colors.primary },
    add: {
      height: form.stepper.button,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
      ...centered,
    },
    addText: { ...kawal.text.chip, color: colors.primary },
    message: { ...kawal.text.bodySmall, color: colors.danger },
    list: { gap: form.chipGap },
    listTitle: { ...kawal.text.badge, color: colors.textMuted },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: kawal.space.s4,
      minHeight: form.reminder.rowHeight,
      paddingHorizontal: kawal.space.s16,
      borderRadius: radius.field,
      ...boxed,
    },
    rowLabel: { ...kawal.text.bodyMedium, color: colors.text, flex: 1 },
    pill: {
      width: form.reminder.pill,
      height: form.reminder.pillHeight,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceSunken,
      ...centered,
    },
    pillOn: { backgroundColor: colors.primary },
    pillText: { ...kawal.text.badge, color: colors.textMuted },
  });
};
