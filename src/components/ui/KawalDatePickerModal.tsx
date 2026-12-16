import { useTranslation } from 'react-i18next';
import { daysShort } from '../../i18n/dateNames.ts';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation, isTactileEnabled } from '../../features/device/motion.ts';
import { monthsFull } from '../../i18n/dateNames.ts';
import { isoWeekday, localDateStr } from '../../domain/time.ts';

export interface KawalDatePickerModalProps {
  visible: boolean;
  /** Nilai terpilih 'YYYY-MM-DD'. */
  value: string;
  onChange: (dateStr: string) => void;
  onClose: () => void;
}

/**
 * Pemilih tanggal Neo-Brutalist (grid 7 hari Sen-Min).
 * Desain baru (tidak ada di design-refs) — disetujui pemilik.
 */
export const KawalDatePickerModal: React.FC<KawalDatePickerModalProps> = ({
  visible,
  value,
  onChange,
  onClose,
}) => {
  const { t } = useTranslation();
  const [viewYear, setViewYear] = useState(0);
  const [viewMonth, setViewMonth] = useState(0); // 0-11

  // Sinkronkan bulan tampilan dengan nilai saat modal dibuka
  useEffect(() => {
    if (visible) {
      const parts = value.split('-').map(Number);
      setViewYear(parts[0] ?? new Date().getFullYear());
      setViewMonth((parts[1] ?? 1) - 1);
    }
  }, [visible, value]);

  if (!visible) return null;

  const today = localDateStr(Date.now());

  // Grid hari: offset awal (Senin = kolom 0) + jumlah hari dalam bulan
  const firstDay = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
  const leadSpaces = isoWeekday(firstDay) - 1;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const monthDateStr = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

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
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdropTouch} onPress={onClose} accessibilityLabel={t('pickers.dateCloseA11y')} />
        <View style={styles.card}>
          {/* Baris judul & tombol tutup X */}
          <View style={styles.topRow}>
            <Text style={styles.title}>{t('pickers.dateTitle')}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('pickers.dateCloseA11y')}
            >
              <X size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Header bulan & navigasi */}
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

          {/* Header hari Sen-Min */}
          <View style={styles.weekHeaderRow}>
            {daysShort().map((w) => (
              <Text key={w} style={styles.weekHeaderText}>
                {w}
              </Text>
            ))}
          </View>

          {/* Grid tanggal */}
          <View style={styles.grid}>
            {Array.from({ length: leadSpaces }).map((_, i) => (
              <View key={`lead-${i}`} style={styles.dayCell} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = monthDateStr(day);
              const isSelected = dateStr === value;
              const isToday = dateStr === today;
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

          {/* Pintasan ke hari ini */}
          <Pressable
            style={({ pressed }) => [
              styles.todayButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            onPress={() => pick(today)}
            accessibilityRole="button"
            accessibilityLabel={t('pickers.todayA11y')}
          >
            <Text style={styles.todayButtonText}>{t('pickers.today')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const BORDER = THEME.shapes.border.width;
const SIZES = THEME.typography.sizes;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.55),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.lg,
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: THEME.colors.paper,
    borderWidth: BORDER,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 20,
    gap: 16,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.button.boxShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
    letterSpacing: 0.5,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.input,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: THEME.shapes.radius.input,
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
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontFamily: THEME.typography.fonts.headline,
    ...SIZES.labelMd,
    fontWeight: '700',
    color: THEME.colors.muted,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellBox: {
    width: 44,
    height: 44,
    borderRadius: THEME.shapes.radius.input,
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
  dayTextToday: {
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  dayTextSelected: {
    fontWeight: '800',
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
    color: THEME.colors.ink,
    letterSpacing: 0.5,
  },
});
