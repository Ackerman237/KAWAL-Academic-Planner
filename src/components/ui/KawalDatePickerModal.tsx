import { useTranslation } from 'react-i18next';
import { daysShort } from '../../i18n/dateNames.ts';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { THEME, type AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';
import { KawalDialog } from './KawalDialog.tsx';
import { monthsFull } from '../../i18n/dateNames.ts';
import { isoWeekday, localDateStr, formatDateIndoShort } from '../../domain/time.ts';

export interface KawalDatePickerModalProps {
  visible: boolean;
  value: string;
  onChange: (dateStr: string) => void;
  onClose: () => void;
}

export const KawalDatePickerModal: React.FC<KawalDatePickerModalProps> = ({
  visible,
  value,
  onChange,
  onClose,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [viewYear, setViewYear] = useState(0);
  const [viewMonth, setViewMonth] = useState(0);

  useEffect(() => {
    if (visible) {
      const parts = value.split('-').map(Number);
      setViewYear(parts[0] ?? new Date().getFullYear());
      setViewMonth((parts[1] ?? 1) - 1);
    }
  }, [visible, value]);

  if (!visible) return null;

  const today = localDateStr(Date.now());

  const firstDay = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
  const leadSpaces = isoWeekday(firstDay) - 1;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const monthDateStr = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  // Satu baris per minggu: lebar persen dengan flexWrap bisa membulat melebihi 100% dan menyisakan 6 kolom.
  const cells: (number | null)[] = [
    ...Array.from({ length: leadSpaces }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const pick = (dateStr: string) => {
    onChange(dateStr);
    onClose();
  };

  return (
    <KawalDialog
      visible={visible}
      onClose={onClose}
      title={t('pickers.dateTitle')}
      closeLabel={t('pickers.dateCloseA11y')}
    >
          
          <View style={styles.selectedBanner}>
            <Text style={styles.selectedBannerText}>{formatDateIndoShort(value || today)}</Text>
            <Pressable
              style={styles.todayChip}
              onPress={() => pick(today)}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.todayA11y')}
            >
              <Text style={styles.todayChipText}>{t('pickers.today')}</Text>
            </Pressable>
          </View>

          <View style={styles.headerRow}>
            <Pressable
              style={({ pressed }) => [
                styles.navButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => moveMonth(-1)}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.prevMonthA11y')}
            >
              <ChevronLeft size={22}color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {monthsFull()[viewMonth]} {viewYear}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.navButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => moveMonth(1)}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.nextMonthA11y')}
            >
              <ChevronRight size={22}color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View style={styles.weekHeaderRow}>
            {daysShort().map((w, idx) => (
              <Text key={w} style={[styles.weekHeaderText, idx === 6 && styles.sundayHeaderText]}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {weeks.map((week, weekIndex) => (
              <View key={weekIndex} style={styles.weekRow}>
                {week.map((day, column) => {
                  if (day === null) return <View key={`blank-${column}`} style={styles.dayCell} />;
                  const dateStr = monthDateStr(day);
                  const isSelected = dateStr === value;
                  const isToday = dateStr === today;
                  const isSunday = column === 6;
                  return (
                    <Pressable
                      key={dateStr}
                      style={styles.dayCell}
                      onPress={() => pick(dateStr)}
                      accessibilityRole="button"
                      accessibilityLabel={`Pilih tanggal ${dateStr}`}
                    >
                      <View
                        style={[
                          styles.dayCellBox,
                          isToday && !isSelected && styles.dayCellToday,
                          isSelected && styles.dayCellSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isSunday && !isSelected && styles.dayTextSunday,
                            isToday && !isSelected && styles.dayTextToday,
                            isSelected && styles.dayTextSelected,
                          ]}
                        >
                          {day}
                        </Text>
                        {isToday && !isSelected && <View style={styles.todayIndicatorDot} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
    </KawalDialog>
  );
};

const BORDER = THEME.shapes.border.width;
const SIZES = THEME.typography.sizes;

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: BORDER,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  selectedBannerText: {
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  todayChip: {
    backgroundColor: THEME.colors.primary,
    borderWidth: BORDER,
    borderColor: THEME.colors.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  todayChipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.onPrimary,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    borderWidth: BORDER,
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
  monthLabel: {
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
  },
  weekHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: BORDER,
    borderBottomColor: THEME.colors.line,
    paddingBottom: 8,
  },
  weekHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.labelMd,
    fontWeight: '700',
    color: THEME.colors.muted,
    textTransform: 'uppercase',
  },
  sundayHeaderText: {
    color: THEME.colors.coralInk,
  },
  grid: {
    rowGap: 6,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellBox: {
    width: 42,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: 'transparent',
    position: 'relative',
  },
  dayCellToday: {
    backgroundColor: THEME.colors.surfacePure,
    borderColor: THEME.colors.line,
  },
  dayCellSelected: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.line,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  dayText: {
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.titleSm,
    fontWeight: '700',
    color: THEME.colors.ink,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  dayTextSunday: {
    color: THEME.colors.coralInk,
  },
  dayTextToday: {
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  dayTextSelected: {
    fontWeight: '800',
    color: THEME.colors.onPrimary,
  },
  todayIndicatorDot: {
    position: 'absolute',
    bottom: 3,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: THEME.colors.ink,
  },
  todayButton: {
    backgroundColor: THEME.colors.primary,
    borderWidth: BORDER,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  todayButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.titleSm,
    fontWeight: '800',
    color: THEME.colors.onPrimary,
    letterSpacing: 0.5,
  },
});
