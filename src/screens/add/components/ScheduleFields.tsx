import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Clock } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppFieldGroup, AppTimeSheet } from '../../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { daysShort } from '../../../i18n/dateNames.ts';
import { formatMinutesToTime } from '../../../domain/time.ts';
import { WEEKDAYS } from '../../../domain/scheduleForm.ts';
import { createStyles } from '../scheduleForm.styles.ts';

export function WeekdayField({ value, onChange }: { value: number; onChange: (weekday: number) => void }) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const labels = daysShort();
  return (
    <AppFieldGroup label={t('form.day')}>
      <View style={styles.days}>
        {WEEKDAYS.map((weekday) => {
          const selected = value === weekday;
          return (
            <Pressable
              key={weekday}
              onPress={() => onChange(weekday)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.day, selected && styles.dayOn]}
            >
              <Text style={[styles.dayText, selected && styles.dayTextOn]}>{labels[weekday - 1]}</Text>
            </Pressable>
          );
        })}
      </View>
    </AppFieldGroup>
  );
}

interface TimeRangeFieldProps {
  startMin: number;
  endMin: number;
  onStart: (startMin: number) => void;
  onEnd: (endMin: number) => void;
  startA11y: string;
  endA11y: string;
  /** Peringatan di bawah kartu jam. */
  children?: React.ReactNode;
}

/** Kartu "Mulai" dan "Selesai" (16:2041). Jam yang salah diberi bingkai merah. */
export function TimeRangeField({ startMin, endMin, onStart, onEnd, startA11y, endA11y, children }: TimeRangeFieldProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();
  const [editing, setEditing] = useState<'start' | 'end' | null>(null);
  const invalid = endMin <= startMin;

  const box = (side: 'start' | 'end', label: string, value: number, a11y: string) => (
    <Pressable
      style={[styles.timeBox, side === 'end' && invalid && styles.invalid]}
      onPress={() => setEditing(side)}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      <Clock size={form.icon} color={colors.textMuted} />
      <View>
        <Text style={styles.timeLabel}>{label}</Text>
        <Text style={styles.timeValue}>{formatMinutesToTime(value)}</Text>
      </View>
    </Pressable>
  );

  return (
    <AppFieldGroup label={t('form.time')}>
      <View style={styles.row}>
        {box('start', t('form.start'), startMin, startA11y)}
        {box('end', t('form.end'), endMin, endA11y)}
      </View>
      {invalid && <Text style={styles.error}>{t('form.endAfterStart')}</Text>}
      {children}
      <AppTimeSheet visible={editing === 'start'} value={startMin} onChange={onStart} onClose={() => setEditing(null)} />
      <AppTimeSheet visible={editing === 'end'} value={endMin} onChange={onEnd} onClose={() => setEditing(null)} />
    </AppFieldGroup>
  );
}

/** Kotak peringatan: bentrok (16:2071) atau belum ada mata kuliah (26:11419). */
export function Notice({ tone, title, body }: { tone: 'danger' | 'warning'; title?: string; body: string }) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  return (
    <View style={[styles.notice, tone === 'danger' ? styles.danger : styles.warning]}>
      <AlertTriangle size={form.notice.icon} color={tone === 'danger' ? colors.danger : colors.warning} />
      <View style={styles.noticeText}>
        {title !== undefined && <Text style={styles.noticeTitle}>{title}</Text>}
        <Text style={[styles.noticeBody, tone === 'warning' && styles.warningText]}>{body}</Text>
      </View>
    </View>
  );
}
