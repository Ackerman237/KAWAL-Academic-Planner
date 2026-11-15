import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Bell,
  User,
  AlertTriangle,
  Clock,
  MapPin,
  CalendarOff,
  Utensils,
} from 'lucide-react-native';
import { THEME } from '../../src/theme/tokens.ts';
import { Card, PressableCard } from '../../src/components/ui/Card.tsx';
import { Badge } from '../../src/components/ui/Badge.tsx';
import type { EventKind } from '../../src/domain/types.ts';
import {
  buildCalendarViewData,
  formatMinutesToTime,
  type CalendarOccurrence,
} from '../../src/data/repositories/calendarRepo.ts';
import {
  MOCK_COURSES,
  MOCK_EVENTS,
  MOCK_EXCEPTIONS,
} from '../../src/data/mockData.ts';

const TIMELINE_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

const FILTER_ITEMS: { key: EventKind | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'LECTURE', label: 'Kuliah' },
  { key: 'PRACTICUM', label: 'Praktikum' },
  { key: 'EXAM', label: 'Ujian' },
  { key: 'PERSONAL', label: 'Pribadi' },
];

export default function CalendarScreen() {
  // Default tanggal: Kamis 19 Nov 2026 (sesuai Stitch spec kamis bentrok)
  const [selectedDate, setSelectedDate] = useState<string>('2026-11-19');
  const [filterKind, setFilterKind] = useState<EventKind | 'ALL'>('ALL');

  // Build reactive calendar view data via repository
  const viewData = useMemo(() => {
    return buildCalendarViewData({
      allEvents: MOCK_EVENTS,
      allExceptions: MOCK_EXCEPTIONS,
      allCourses: MOCK_COURSES,
      selectedDate,
      filterKind,
    });
  }, [selectedDate, filterKind]);

  // Handler navigasi minggu
  const navigateWeek = (offsetDays: number) => {
    const current = new Date(selectedDate + 'T00:00:00Z');
    const target = new Date(current.getTime() + offsetDays * 86_400_000);
    setSelectedDate(target.toISOString().split('T')[0]!);
  };

  const jumpToToday = () => {
    setSelectedDate('2026-11-19');
  };

  // Group occurrences berdasarkan jam mulai (07:00, 08:00, dst.)
  const occurrencesByHour = useMemo(() => {
    const map = new Map<number, CalendarOccurrence[]>();
    for (const h of TIMELINE_HOURS) {
      map.set(h, []);
    }

    for (const occ of viewData.dayOccurrences) {
      const startHour = Math.floor(occ.startMin / 60);
      const list = map.get(startHour);
      if (list) {
        list.push(occ);
      } else {
        map.set(startHour, [occ]);
      }
    }
    return map;
  }, [viewData.dayOccurrences]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. App Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerDot} />
            <Text style={styles.headerTitle}>JADWAL KULIAH</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={styles.iconButton}
              accessibilityLabel="Notifikasi Kampus"
            >
              <Bell size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <View style={styles.avatarButton}>
              <User size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </View>
          </View>
        </View>

        {/* 2. Month Selector & Header Controls */}
        <View style={styles.monthControlsRow}>
          <View style={styles.monthLeft}>
            <View style={styles.monthBadge}>
              <CalendarIcon size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.monthText}>{viewData.monthTitle}</Text>
            </View>
            <View style={styles.navButtonGroup}>
              <Pressable
                style={styles.navButton}
                onPress={() => navigateWeek(-7)}
                accessibilityLabel="Minggu Sebelumnya"
              >
                <ChevronLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                style={styles.navButton}
                onPress={() => navigateWeek(7)}
                accessibilityLabel="Minggu Berikutnya"
              >
                <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          <View style={styles.monthRight}>
            <Pressable
              style={styles.todayButton}
              onPress={jumpToToday}
              accessibilityLabel="Kembali ke Hari Ini"
            >
              <Text style={styles.todayButtonText}>Hari ini</Text>
            </Pressable>
            <Pressable
              style={styles.tuneButton}
              accessibilityLabel="Opsi Tampilan"
            >
              <SlidersHorizontal size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* 3. Weekly 7-Day Strip (Sen - Min) */}
        <View style={styles.dayStripContainer}>
          <View style={styles.dayStripGrid}>
            {viewData.weekDays.map((day) => {
              const isSelected = day.isoDate === selectedDate;
              return (
                <Pressable
                  key={day.isoDate}
                  onPress={() => setSelectedDate(day.isoDate)}
                  style={[
                    styles.dayStripCell,
                    isSelected ? styles.dayStripCellSelected : styles.dayStripCellInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNameText,
                      isSelected && styles.dayNameTextSelected,
                    ]}
                  >
                    {day.dayName}
                  </Text>
                  <Text
                    style={[
                      styles.dayNumberText,
                      isSelected && styles.dayNumberTextSelected,
                    ]}
                  >
                    {day.dayNumber}
                  </Text>

                  {/* Dot indicators */}
                  <View style={styles.dotRow}>
                    {day.dotCount > 0 ? (
                      Array.from({ length: Math.min(day.dotCount, 2) }).map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.dot,
                            day.hasConflict && i === 1
                              ? styles.dotConflict
                              : isSelected
                              ? styles.dotSelected
                              : styles.dotNormal,
                          ]}
                        />
                      ))
                    ) : (
                      <View style={[styles.dot, styles.dotEmpty]} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 4. Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScrollContent}
          style={styles.chipsContainer}
        >
          {FILTER_ITEMS.map((item) => {
            const isActive = filterKind === item.key;
            const count = viewData.kindCounts[item.key] ?? 0;
            const label =
              item.key === 'ALL'
                ? `Semua (${count})`
                : `${item.label}${count > 0 ? ` (${count})` : ''}`;

            return (
              <Pressable
                key={item.key}
                onPress={() => setFilterKind(item.key)}
                style={[
                  styles.filterChip,
                  isActive ? styles.filterChipActive : styles.filterChipInactive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 5. Agenda Conflict Warning Card (Hanya muncul jika ada bentrok) */}
        {viewData.conflicts.length > 0 && (
          <View style={styles.alertContainer}>
            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconBox}>
                  <AlertTriangle size={18} color={THEME.colors.coral} strokeWidth={2.5} />
                </View>
                <View style={styles.alertTextGroup}>
                  <Text style={styles.alertTitle}>
                    {viewData.conflicts.length} Jadwal Bentrok Terdeteksi
                  </Text>
                  <Text style={styles.alertSubtitle}>
                    {viewData.conflictSummary}
                  </Text>
                </View>
              </View>
              <View style={styles.alertBadge}>
                <Text style={styles.alertBadgeText}>BENTROK</Text>
              </View>
            </View>
          </View>
        )}

        {/* 6. Hourly Timeline Grid */}
        <View style={styles.timelineSection}>
          {TIMELINE_HOURS.map((hour) => {
            const hourFormatted = `${hour.toString().padStart(2, '0')}:00`;
            const occsInHour = occurrencesByHour.get(hour) ?? [];
            const isElevenHour = hour === 11 && selectedDate === '2026-11-19';
            const isNoon = hour === 12;

            return (
              <View key={hour} style={styles.timelineRow}>
                {/* Kolom Jam */}
                <View style={styles.hourLabelCol}>
                  <Text style={styles.hourText}>{hourFormatted}</Text>
                </View>

                {/* Kolom Garis & Konten */}
                <View style={styles.hourContentCol}>
                  <View style={styles.hourDividerLine} />

                  {/* Indikator Waktu Sekarang (11:00) */}
                  {isElevenHour && (
                    <View style={styles.nowIndicatorRow}>
                      <View style={styles.nowDot} />
                      <View style={styles.nowLine} />
                      <View style={styles.nowBadge}>
                        <Text style={styles.nowBadgeText}>11:00 SEKARANG</Text>
                      </View>
                    </View>
                  )}

                  {/* Jeda Ishoma (12:00) */}
                  {isNoon && (
                    <View style={styles.ishomaBanner}>
                      <Utensils size={14} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.ishomaText}>JEDA ISTIRAHAT & ISHOMA</Text>
                    </View>
                  )}

                  {/* Event Cards dalam jam ini */}
                  {occsInHour.map((occ) => {
                    return (
                      <View key={occ.id} style={styles.eventCardWrapper}>
                        {occ.isCancelled ? (
                          // Card Dibatalkan (Strikethrough)
                          <View style={styles.cancelledCard}>
                            <View style={styles.cardHeader}>
                              <View style={styles.cancelledBadge}>
                                <CalendarOff size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                                <Text style={styles.cancelledBadgeText}>DIBATALKAN</Text>
                              </View>
                              <View style={styles.timeTag}>
                                <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.timeTagTextCancelled}>
                                  {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.cancelledCardTitle}>
                              {occ.title}
                            </Text>

                            {occ.exceptionNote ? (
                              <Text style={styles.cancelledNote}>
                                {occ.exceptionNote}
                              </Text>
                            ) : null}

                            <View style={styles.cardFooter}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerTextCancelled}>
                                  {occ.room ?? 'Ruang belum ditentukan'}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                        ) : occ.isConflicted ? (
                          // Card Bentrok (Coral Tinted)
                          <View style={styles.conflictedCard}>
                            <View style={styles.cardHeader}>
                              <View style={styles.conflictBadgeRow}>
                                <View style={styles.conflictBadge}>
                                  <AlertTriangle size={12} color={THEME.colors.surface} strokeWidth={2.5} />
                                  <Text style={styles.conflictBadgeText}>BENTROK</Text>
                                </View>
                                <View style={styles.overlapPill}>
                                  <Text style={styles.overlapPillText}>Tumpang tindih 40 menit</Text>
                                </View>
                              </View>
                              <View style={styles.timeTag}>
                                <Clock size={12} color={THEME.colors.coral} strokeWidth={2} />
                                <Text style={styles.timeTagTextConflict}>
                                  {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.conflictedCardTitle}>
                              {occ.title}
                            </Text>

                            {occ.conflictDetails ? (
                              <Text style={styles.conflictDetailsText}>
                                {occ.conflictDetails}
                              </Text>
                            ) : null}

                            <View style={styles.cardFooterConflict}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerText}>
                                  {occ.room ?? 'Ruang belum ditentukan'}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                        ) : (
                          // Normal Schedule Card
                          <View
                            style={[
                              styles.normalCard,
                              {
                                backgroundColor:
                                  THEME.colors.course[
                                    (occ.courseColorKey as keyof typeof THEME.colors.course) ??
                                      'periwinkle'
                                  ] ?? THEME.colors.periwinkle,
                              },
                            ]}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.codeBadge}>
                                <Text style={styles.codeBadgeText}>
                                  {occ.courseCode
                                    ? `${occ.courseCode} · ${occ.kind === 'PRACTICUM' ? 'Praktikum Lab' : 'Kuliah'}`
                                    : occ.title}
                                </Text>
                              </View>
                              <View style={styles.timeTag}>
                                <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.timeTagText}>
                                  {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.cardTitle}>{occ.title}</Text>

                            <View style={styles.cardFooter}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerTextBold}>
                                  {occ.room ?? 'Ruang belum ditentukan'}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>

        {/* Empty state bila tidak ada jadwal sama sekali hari ini */}
        {viewData.dayOccurrences.length === 0 && (
          <View style={styles.emptyContainer}>
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Tidak ada jadwal perkuliahan</Text>
              <Text style={styles.emptySubtitle}>
                Manfaatkan waktu luang untuk belajar mandiri atau mengerjakan tugas!
              </Text>
            </Card>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
  },
  scrollContent: {
    paddingBottom: THEME.spacing.bottomNavClearance,
  },

  // 1. App Header
  header: {
    height: 60,
    paddingHorizontal: THEME.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.paper,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerDot: {
    width: 12,
    height: 12,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.primary,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 18,
    fontWeight: '700',
    color: THEME.colors.ink,
    letterSpacing: -0.25,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarButton: {
    width: 32,
    height: 32,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
  },

  // 2. Month Controls Row
  monthControlsRow: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  monthText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  navButtonGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  navButton: {
    width: 32,
    height: 32,
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  monthRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayButton: {
    backgroundColor: THEME.colors.primary,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  todayButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  tuneButton: {
    width: 36,
    height: 36,
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },

  // 3. Weekly 7-Day Strip
  dayStripContainer: {
    paddingHorizontal: THEME.spacing.lg,
    paddingBottom: 12,
  },
  dayStripGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayStripCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
  },
  dayStripCellInactive: {
    backgroundColor: THEME.colors.surface,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  dayStripCellSelected: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  dayNameText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
  },
  dayNameTextSelected: {
    fontWeight: '700',
  },
  dayNumberText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 20,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginVertical: 4,
  },
  dayNumberTextSelected: {
    fontWeight: '800',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    height: 6,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotNormal: {
    backgroundColor: THEME.colors.ink,
  },
  dotSelected: {
    backgroundColor: THEME.colors.ink,
  },
  dotConflict: {
    backgroundColor: THEME.colors.coral,
  },
  dotEmpty: {
    opacity: 0,
  },

  // 4. Filter Chips
  chipsContainer: {
    marginBottom: 16,
  },
  chipsScrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  filterChipActive: {
    backgroundColor: THEME.colors.primary,
  },
  filterChipInactive: {
    backgroundColor: THEME.colors.surface,
  },
  filterChipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  filterChipTextActive: {
    fontWeight: '700',
  },

  // 5. Conflict Alert Card
  alertContainer: {
    paddingHorizontal: THEME.spacing.lg,
    marginBottom: 16,
  },
  alertCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  alertIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFDAD5',
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTextGroup: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  alertSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  alertBadge: {
    backgroundColor: '#FFDAD5',
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  alertBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.coral,
  },

  // 6. Timeline Section
  timelineSection: {
    paddingHorizontal: THEME.spacing.lg,
  },
  timelineRow: {
    flexDirection: 'row',
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  hourLabelCol: {
    width: 48,
    paddingTop: 2,
  },
  hourText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  hourContentCol: {
    flex: 1,
    marginLeft: 8,
    position: 'relative',
  },
  hourDividerLine: {
    height: 2,
    backgroundColor: 'rgba(23, 23, 23, 0.15)',
    marginTop: 8,
    marginBottom: 8,
  },

  // Current Time Line
  nowIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  nowDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: THEME.colors.coral,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    marginLeft: -5,
  },
  nowLine: {
    flex: 1,
    height: 2,
    backgroundColor: THEME.colors.coral,
  },
  nowBadge: {
    backgroundColor: THEME.colors.coral,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 4,
  },
  nowBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.surface,
  },

  // Ishoma Banner
  ishomaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#EAE6DB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(23, 23, 23, 0.3)',
    marginVertical: 6,
  },
  ishomaText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
    letterSpacing: 0.5,
  },

  // Event Cards
  eventCardWrapper: {
    marginVertical: 6,
  },
  normalCard: {
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 12,
    padding: 14,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  conflictedCard: {
    backgroundColor: '#FFF2F0',
    borderWidth: 2,
    borderColor: THEME.colors.coral,
    borderRadius: 12,
    padding: 14,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  cancelledCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 12,
    padding: 14,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  codeBadge: {
    backgroundColor: THEME.colors.ink,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  codeBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.surface,
    textTransform: 'uppercase',
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeTagText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  timeTagTextConflict: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.coral,
  },
  timeTagTextCancelled: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
    textDecorationLine: 'line-through',
  },

  conflictBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  conflictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.coral,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  conflictBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.surface,
  },
  overlapPill: {
    backgroundColor: '#FFDAD5',
    borderWidth: 1,
    borderColor: THEME.colors.coral,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  overlapPillText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.coral,
  },

  cancelledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EAE6DB',
    borderWidth: 1,
    borderColor: THEME.colors.ink,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  cancelledBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.ink,
  },

  cardTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: 8,
  },
  conflictedCardTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: 4,
  },
  conflictDetailsText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: '#8A1B12',
    marginBottom: 8,
    lineHeight: 16,
  },
  cancelledCardTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
    textDecorationLine: 'line-through',
    marginBottom: 4,
  },
  cancelledNote: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    lineHeight: 16,
  },

  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(23, 23, 23, 0.15)',
  },
  cardFooterConflict: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255, 112, 93, 0.3)',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.ink,
  },
  footerTextBold: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  footerTextCancelled: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    color: '#666',
    textDecorationLine: 'line-through',
  },

  // Empty State
  emptyContainer: {
    paddingHorizontal: THEME.spacing.lg,
    marginTop: 20,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
});
