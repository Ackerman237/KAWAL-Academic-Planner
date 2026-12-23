import React, { useRef } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react-native';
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
  /** Hanya minggu dari tanggal terpilih, dengan pegangan untuk membuka. */
  collapsed: boolean;
  hasItems: (date: string) => boolean;
  onSelect: (date: string) => void;
  /** Geser kiri/kanan: pindah bulan, atau pindah minggu saat menyusut. */
  onShift: (offset: number) => void;
  onExpand: () => void;
}

export function MonthCard({ cells, selected, today, collapsed, hasItems, onSelect, onShift, onExpand }: MonthCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { swipeDistance, handleIcon } = theme.kawal.calendar;
  const shiftRef = useRef(onShift);
  shiftRef.current = onShift;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) >= swipeDistance) shiftRef.current(g.dx < 0 ? 1 : -1);
      },
    })
  ).current;

  const allWeeks = monthWeeks(cells);
  const weeks = collapsed ? allWeeks.filter((week) => week.some((c) => c.date === selected)) : allWeeks;

  return (
    <View
      {...pan.panHandlers}
      style={styles.monthCard}
      accessibilityActions={[
        { name: 'next', label: t(collapsed ? 'calendar.nextWeek' : 'calendar.nextMonth') },
        { name: 'previous', label: t(collapsed ? 'calendar.prevWeek' : 'calendar.prevMonth') },
      ]}
      onAccessibilityAction={(e) => onShift(e.nativeEvent.actionName === 'next' ? 1 : -1)}
    >
      <View style={styles.week}>
        {daysShort().map((name) => (
          <Text key={name} style={styles.weekday}>{name}</Text>
        ))}
      </View>
      {weeks.map((week) => (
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
      {collapsed && (
        <Pressable
          style={styles.expandHandle}
          onPress={onExpand}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('calendar.expandCalendar')}
        >
          <ChevronDown size={handleIcon} strokeWidth={2} color={theme.kawal.colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}
