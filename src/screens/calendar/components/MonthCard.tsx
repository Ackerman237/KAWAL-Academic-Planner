import React, { useRef } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { monthWeeks } from '../../../domain/agenda.ts';
import type { MonthGridCell } from '../../../domain/time.ts';
import { daysShort } from '../../../i18n/dateNames.ts';
import { createStyles } from '../calendar.styles.ts';

interface MonthCardProps {
  cells: MonthGridCell[];
  selected: string;
  today: string;
  hasItems: (date: string) => boolean;
  onSelect: (date: string) => void;
  onShiftMonth: (offset: number) => void;
}

/** Kalender bulan. Geser kiri/kanan untuk pindah bulan. */
export function MonthCard({ cells, selected, today, hasItems, onSelect, onShiftMonth }: MonthCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { swipeDistance } = theme.kawal.calendar;
  const shiftRef = useRef(onShiftMonth);
  shiftRef.current = onShiftMonth;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) >= swipeDistance) shiftRef.current(g.dx < 0 ? 1 : -1);
      },
    })
  ).current;

  return (
    <View
      {...pan.panHandlers}
      style={styles.monthCard}
      accessibilityActions={[
        { name: 'next', label: t('calendar.nextMonth') },
        { name: 'previous', label: t('calendar.prevMonth') },
      ]}
      onAccessibilityAction={(e) => onShiftMonth(e.nativeEvent.actionName === 'next' ? 1 : -1)}
    >
      <View style={styles.week}>
        {daysShort().map((name) => (
          <Text key={name} style={styles.weekday}>{name}</Text>
        ))}
      </View>
      {monthWeeks(cells).map((week) => (
        <View key={week[0]!.date} style={styles.week}>
          {week.map((cell) => {
            const isSelected = cell.date === selected;
            const marked = hasItems(cell.date);
            return (
              <Pressable
                key={cell.date}
                onPress={() => onSelect(cell.date)}
                style={[styles.day, cell.date === today && styles.dayToday, isSelected && styles.daySelected]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={t('home.dateA11y', { day: cell.dayNumber })}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    !cell.isCurrentMonth && styles.dayOutside,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  {cell.dayNumber}
                </Text>
                <View style={[styles.dayDot, marked && (isSelected ? styles.dayDotSelected : styles.dayDotMarked)]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
