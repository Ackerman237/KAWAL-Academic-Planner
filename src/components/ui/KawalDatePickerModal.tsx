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
import { MONTHS_FULL_ID, isoWeekday, localDateStr } from '../../domain/time.ts';

export interface KawalDatePickerModalProps {
  visible: boolean;
  /** Nilai terpilih 'YYYY-MM-DD'. */
  value: string;
  onChange: (dateStr: string) => void;
  onClose: () => void;
}

const WEEK_HEADER = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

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
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdropTouch} onPress={onClose} accessibilityLabel="Tutup pemilih tanggal" />
        <View style={styles.card}>
          {/* Baris judul & tombol tutup X */}
          <View style={styles.topRow}>
            <Text style={styles.title}>PILIH TANGGAL</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup pemilih tanggal"
            >
              <X size={15} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Header bulan & navigasi */}
          <View style={styles.headerRow}>
            <Pressable
              style={({ pressed }) => [
                styles.navButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => moveMonth(-1)}
              accessibilityRole="button"
              accessibilityLabel="Bulan sebelumnya"
            >
              <ChevronLeft size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {MONTHS_FULL_ID[viewMonth]} {viewYear}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.navButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => moveMonth(1)}
              accessibilityRole="button"
              accessibilityLabel="Bulan berikutnya"
            >
              <ChevronRight size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Header hari Sen-Min */}
          <View style={styles.weekHeaderRow}>
            {WEEK_HEADER.map((w) => (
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
    padding: THEME.spacing.lg,
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: THEME.colors.paper,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.card,
    padding: 16,
    gap: 12,
    shadowColor: THEME.colors.ink,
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
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.ink,
    letterSpacing: 0.5,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  navButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  monthLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
  },
  weekHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: THEME.overlay.ink(0.12),
    paddingBottom: 4,
  },
  weekHeaderText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.muted,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellBox: {
    width: 36,
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    position: 'relative',
  },
  dayCellToday: {
    backgroundColor: THEME.colors.surfacePure,
    borderColor: THEME.colors.ink,
  },
  dayCellSelected: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.ink,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  dayText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: THEME.colors.ink,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    paddingTop: 1,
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
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.colors.ink,
  },
});
