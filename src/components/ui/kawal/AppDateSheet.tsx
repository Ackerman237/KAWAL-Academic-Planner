import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import { AppSheet } from './AppSheet.tsx';
import { AppButton } from './AppButton.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { daysShort, monthsFull } from '../../../i18n/dateNames.ts';
import { buildMonthGridMatrix, localDateStr } from '../../../domain/time.ts';
import { monthWeeks } from '../../../domain/agenda.ts';

export interface AppDateSheetProps {
  visible: boolean;
  /** "YYYY-MM-DD". */
  value: string;
  onChange: (dateStr: string) => void;
  onClose: () => void;
}

/** Lembar "Pilih tanggal" (16:1653). */
export const AppDateSheet: React.FC<AppDateSheetProps> = ({ visible, value, onChange, onClose }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();
  const [picked, setPicked] = useState(value);
  // "YYYY-MM" dari bulan yang sedang dilihat.
  const [month, setMonth] = useState(value.slice(0, 7));

  useEffect(() => {
    if (!visible) return;
    setPicked(value);
    setMonth(value.slice(0, 7));
  }, [visible, value]);

  const today = localDateStr(Date.now());
  const [year, monthNumber] = month.split('-').map(Number);

  const moveMonth = (delta: number) => {
    setMonth(localDateStr(new Date(year!, monthNumber! - 1 + delta, 1).getTime()).slice(0, 7));
  };

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('pickers.dateCloseA11y')}
      title={t('dateSheet.title')}
      actionLabel={t('dateSheet.today')}
      onAction={() => {
        setPicked(today);
        setMonth(today.slice(0, 7));
      }}
      footer={
        <>
          <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={onClose} style={styles.button} />
          <AppButton
            title={t('dateSheet.pick')}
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
      <View style={styles.monthRow}>
        <Pressable style={styles.nav} onPress={() => moveMonth(-1)} accessibilityRole="button" accessibilityLabel={t('pickers.prevMonthA11y')}>
          <ChevronLeft size={form.dayIcon} color={colors.text} />
        </Pressable>
        <Text style={styles.month}>
          {monthsFull()[monthNumber! - 1]} {year}
        </Text>
        <Pressable style={styles.nav} onPress={() => moveMonth(1)} accessibilityRole="button" accessibilityLabel={t('pickers.nextMonthA11y')}>
          <ChevronRight size={form.dayIcon} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {daysShort().map((name) => (
          <Text key={name} style={styles.weekday}>{name}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {monthWeeks(buildMonthGridMatrix(`${month}-01`)).map((week) => (
          <View key={week[0]!.date} style={styles.week}>
            {week.map((cell) => {
              const selected = cell.date === picked;
              return (
                <Pressable
                  key={cell.date}
                  style={styles.cell}
                  onPress={() => {
                    setPicked(cell.date);
                    setMonth(cell.date.slice(0, 7));
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={cell.date}
                >
                  <View style={[styles.day, cell.date === today && styles.today, selected && styles.selected]}>
                    <Text style={[styles.dayText, !cell.isCurrentMonth && !selected && styles.dayOutside, selected && styles.dayTextSelected]}>
                      {cell.dayNumber}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </AppSheet>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  button: { flex: 1 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: kawal.size.touch, height: kawal.size.touch, alignItems: 'center', justifyContent: 'center' },
  month: { ...kawal.text.itemTitle, color: kawal.colors.text },
  week: { flexDirection: 'row' },
  weekday: { ...kawal.text.weekday, flex: 1, textAlign: 'center', color: kawal.colors.textMuted },
  grid: { gap: kawal.space.s4 },
  cell: { flex: 1, alignItems: 'center' },
  day: {
    width: kawal.form.day,
    height: kawal.form.day,
    borderRadius: kawal.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { borderWidth: kawal.border.strong, borderColor: kawal.colors.primary },
  selected: { backgroundColor: kawal.colors.primary },
  dayText: { ...kawal.text.bodyMedium, color: kawal.colors.text },
  dayOutside: { color: kawal.colors.text, opacity: kawal.outsideDayOpacity },
  dayTextSelected: { color: kawal.colors.onPrimary },
});
