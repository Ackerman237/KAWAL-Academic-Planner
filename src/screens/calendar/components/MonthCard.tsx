import React, { useMemo, useRef, type RefObject } from 'react';
import { Animated, PanResponder, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { MonthFold } from '../../../domain/agenda.ts';
import type { MonthGridCell } from '../../../domain/time.ts';
import { daysShort } from '../../../i18n/dateNames.ts';
import { createStyles } from '../calendar.styles.ts';

interface MonthCardProps {
  /** Untuk sorotan tur dan tips. */
  targetRef: RefObject<View>;
  weeks: MonthGridCell[][];
  selected: string;
  today: string;
  /** Lebih dekat ke satu minggu daripada terbuka penuh. */
  collapsed: boolean;
  fold: MonthFold;
  /** Posisi gulir agenda; tinggi kartu mengikutinya. */
  scrollY: Animated.Value;
  /** Kartu ditarik naik atau turun sejauh `dy`. */
  onPull: (dy: number, phase: 'start' | 'move' | 'end') => void;
  hasItems: (date: string) => boolean;
  onSelect: (date: string) => void;
  /** Geser kiri/kanan: pindah bulan, atau pindah minggu saat menyusut. */
  onShift: (offset: number) => void;
  onExpand: () => void;
}

export function MonthCard({
  targetRef, weeks, selected, today, collapsed, fold, scrollY, onPull, hasItems, onSelect, onShift, onExpand,
}: MonthCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { swipeDistance, handleIcon } = theme.kawal.calendar;
  const handlers = useRef({ onShift, onPull });
  handlers.current = { onShift, onPull };
  const vertical = useRef(false);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => {
        const [dx, dy] = [Math.abs(g.dx), Math.abs(g.dy)];
        vertical.current = dy > dx;
        return (dx > 12 && dx > dy * 1.5) || (dy > 12 && dy > dx * 1.5);
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        if (vertical.current) handlers.current.onPull(0, 'start');
      },
      onPanResponderMove: (_, g) => {
        if (vertical.current) handlers.current.onPull(g.dy, 'move');
      },
      onPanResponderRelease: (_, g) => {
        if (vertical.current) handlers.current.onPull(g.dy, 'end');
        else if (Math.abs(g.dx) >= swipeDistance) handlers.current.onShift(g.dx < 0 ? 1 : -1);
      },
    })
  ).current;

  const { range, lift } = fold;
  // Hanya geseran, tanpa mengubah tata letak: badan kartu naik, isinya digeser balik supaya diam.
  // Jangan pakai Reanimated di sini: Modal di layar ini jadi terbuka tetapi tidak terlihat.
  const motion = useMemo(() => {
    const follow = (end: number) =>
      scrollY.interpolate({ inputRange: [0, range], outputRange: [0, end], extrapolate: 'clamp' });
    return {
      body: { transform: [{ translateY: follow(-range) }] },
      still: { transform: [{ translateY: follow(range) }] },
      weeks: { transform: [{ translateY: follow(-lift) }] },
      // Baru muncul di sepertiga akhir, supaya tidak menimpa angka tanggal.
      handle: {
        opacity: scrollY.interpolate({ inputRange: [(range * 2) / 3, range], outputRange: [0, 1], extrapolate: 'clamp' }),
      },
    };
  }, [scrollY, range, lift]);

  return (
    <View
      ref={targetRef}
      collapsable={false}
      {...pan.panHandlers}
      pointerEvents="box-none"
      style={[styles.monthFrame, { marginBottom: -range }]}
      accessibilityActions={[
        { name: 'next', label: t(collapsed ? 'calendar.nextWeek' : 'calendar.nextMonth') },
        { name: 'previous', label: t(collapsed ? 'calendar.prevWeek' : 'calendar.prevMonth') },
      ]}
      onAccessibilityAction={(e) => onShift(e.nativeEvent.actionName === 'next' ? 1 : -1)}
    >
      <Animated.View style={[styles.monthCard, motion.body]}>
        <Animated.View style={[styles.week, motion.still]}>
          {daysShort().map((name, i) => (
            <Text key={name} style={[styles.weekday, i === 6 && styles.sunday]}>{name}</Text>
          ))}
        </Animated.View>
        <Animated.View style={[styles.weeksClip, motion.still]}>
          <Animated.View style={[styles.weeks, motion.weeks]}>
            {weeks.map((week) => (
              <View
                key={week[0]!.date}
                style={styles.week}
                importantForAccessibility={collapsed && !week.some((c) => c.date === selected) ? 'no-hide-descendants' : 'auto'}
              >
                {week.map((cell, i) => {
                  const isSelected = cell.date === selected;
                  const marked = hasItems(cell.date);
                  return (
                    <Pressable
                      key={cell.date}
                      onPress={() => onSelect(cell.date)}
                      style={[styles.day, cell.date === today && styles.dayToday, isSelected && styles.daySelected]}
                      hitSlop={{ top: 2, bottom: 2 }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={t('home.dateA11y', { day: cell.dayNumber })}
                    >
                      <Text
                        style={[
                          styles.dayNumber,
                          i === 6 && styles.sunday,
                          !cell.isCurrentMonth && !isSelected && styles.dayOutside,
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
          </Animated.View>
        </Animated.View>
        <View style={styles.monthFoot} />
        <Animated.View
          style={[styles.expandHandle, motion.handle]}
          pointerEvents={collapsed ? 'auto' : 'none'}
          importantForAccessibility={collapsed ? 'auto' : 'no-hide-descendants'}
        >
          <Pressable
            style={styles.expandPress}
            onPress={onExpand}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.expandCalendar')}
          >
            <ChevronDown size={handleIcon} strokeWidth={2} color={theme.kawal.colors.textMuted} />
          </Pressable>
        </Animated.View>
      </Animated.View>
      <View style={styles.monthTop} pointerEvents="none" />
    </View>
  );
}
