import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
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
import { THEME } from '../../theme/tokens.ts';
import { Card } from '../../components/ui/Card.tsx';
import { localTodayStr } from '../../domain/time.ts';
import type { EventKind } from '../../domain/types.ts';
import {
  buildCalendarViewData,
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
  type CalendarOccurrence,
  type ConflictPair,
} from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { styles } from './calendar.styles.ts';

const TIMELINE_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

const FILTER_ITEMS: { key: EventKind | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'LECTURE', label: 'Kuliah' },
  { key: 'PRACTICUM', label: 'Praktikum' },
  { key: 'EXAM', label: 'Ujian' },
  { key: 'PERSONAL', label: 'Pribadi' },
];

export default function CalendarScreen() {
  const router = useRouter();
  // Default tanggal: hari ini menurut perangkat
  const [selectedDate, setSelectedDate] = useState<string>(() => localTodayStr(Date.now()));
  const [filterKind, setFilterKind] = useState<EventKind | 'ALL'>('ALL');
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Re-query database saat layar kalender difokuskan
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Build reactive calendar view data via repository
  const viewData = useMemo(() => {
    return buildCalendarViewData({
      allEvents: getEventsFromDb(),
      allExceptions: getExceptionsFromDb(),
      allCourses: getCoursesFromDb(),
      selectedDate,
      filterKind,
    });
  }, [selectedDate, filterKind, refreshKey]);

  // Handler buka modal bentrok
  const openConflictModal = (conflict: ConflictPair) => {
    router.push({
      pathname: '/modals/conflict-warning',
      params: {
        courseName: conflict.occA.courseName ?? conflict.occA.title,
        existingTime: `${formatMinutesToTime(conflict.occA.startMin)}–${formatMinutesToTime(conflict.occA.endMin)}`,
        existingRoom: conflict.occA.room ?? 'Gedung C 2.04',
        incomingName: conflict.occB.courseName ?? conflict.occB.title,
        incomingTime: `${formatMinutesToTime(conflict.occB.startMin)}–${formatMinutesToTime(conflict.occB.endMin)}`,
        incomingRoom: conflict.occB.room ?? 'Gedung B 1.12',
        overlapMinutes: conflict.overlapMinutes.toString(),
      },
    });
  };

  // Handler navigasi minggu
  const navigateWeek = (offsetDays: number) => {
    const current = new Date(selectedDate + 'T00:00:00Z');
    const target = new Date(current.getTime() + offsetDays * 86_400_000);
    setSelectedDate(target.toISOString().split('T')[0]!);
  };

  const jumpToToday = () => {
    setSelectedDate(localTodayStr(Date.now()));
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
                style={({ pressed }) => [
                  styles.navButton,
                  pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(-7)}
                accessibilityLabel="Minggu Sebelumnya"
              >
                <ChevronLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.navButton,
                  pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(7)}
                accessibilityLabel="Minggu Berikutnya"
              >
                <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          <View style={styles.monthRight}>
            <Pressable
              style={({ pressed }) => [
                styles.todayButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={jumpToToday}
              accessibilityLabel="Kembali ke Hari Ini"
            >
              <Text style={styles.todayButtonText}>Hari ini</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.tuneButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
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
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${day.dayName}, tanggal ${day.dayNumber}${day.hasConflict ? ', ada jadwal bentrok' : day.dotCount > 0 ? `, ${day.dotCount} agenda` : ', tidak ada agenda'}`}
                  style={({ pressed }) => [
                    styles.dayStripCell,
                    isSelected ? styles.dayStripCellSelected : styles.dayStripCellInactive,
                    pressed && !isSelected && { transform: [{ translateX: 1 }, { translateY: 1 }] },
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
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Filter ${label}`}
                style={({ pressed }) => [
                  styles.filterChip,
                  isActive ? styles.filterChipActive : styles.filterChipInactive,
                  pressed && !isActive && { transform: [{ translateX: 1 }, { translateY: 1 }] },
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
          <Pressable
            style={({ pressed }) => [
              styles.alertContainer,
              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={() => openConflictModal(viewData.conflicts[0]!)}
            accessibilityLabel="Peringatan jadwal bentrok"
          >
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
          </Pressable>
        )}

        {/* 6. Hourly Timeline Grid */}
        <View style={styles.timelineSection}>
          {TIMELINE_HOURS.map((hour) => {
            const hourFormatted = `${hour.toString().padStart(2, '0')}:00`;
            const occsInHour = occurrencesByHour.get(hour) ?? [];
            const isElevenHour = hour === new Date().getHours() && selectedDate === localTodayStr(Date.now());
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
                        <Text style={styles.nowBadgeText}>{hourFormatted} SEKARANG</Text>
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
                          // Card Bentrok (Coral Tinted) - Tekan untuk membuka modal bentrok
                          <Pressable
                            style={({ pressed }) => [
                              styles.conflictedCard,
                              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
                            ]}
                            onPress={() => {
                              const pair = viewData.conflicts.find(
                                (c) => c.occA.id === occ.id || c.occB.id === occ.id
                              );
                              if (pair) {
                                openConflictModal(pair);
                              }
                            }}
                            accessibilityLabel={`Jadwal bentrok ${occ.title}`}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.conflictBadgeRow}>
                                <View style={styles.conflictBadge}>
                                  <AlertTriangle size={12} color={THEME.colors.surface} strokeWidth={2.5} />
                                  <Text style={styles.conflictBadgeText}>BENTROK</Text>
                                </View>
                                <View style={styles.overlapPill}>
                                  <Text style={styles.overlapPillText}>
                                    Tumpang tindih {viewData.conflicts.find((c) => c.occA.id === occ.id || c.occB.id === occ.id)?.overlapMinutes ?? 0} menit
                                  </Text>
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
                          </Pressable>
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
