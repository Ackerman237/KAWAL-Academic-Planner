import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Search,
  Settings,
  ChevronDown,
  Layers,
  Plus,
  User,
  Clock,
  MapPin,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import {
  buildCoursesViewData,
  getCoursesFromDb,
  type EnrichedCourseItem,
} from '../../data/repositories/coursesRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import {
  MOCK_EVENTS,
  MOCK_SEMESTER,
} from '../../data/mockData.ts';
import { styles } from './courses.styles.ts';

export default function CoursesScreen() {
  const viewData = useMemo(() => {
    return buildCoursesViewData({
      allCourses: getCoursesFromDb(),
      allEvents: MOCK_EVENTS,
      allTasks: getTasksFromDb(),
      semesterId: MOCK_SEMESTER.id,
    });
  }, []);

  const renderCourseCard = (item: EnrichedCourseItem) => {
    const courseColor =
      THEME.colors.course[
        (item.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;

    return (
      <Pressable
        key={item.id}
        style={styles.courseCard}
        accessibilityLabel={`Mata kuliah ${item.name}`}
      >
        {/* Pita Warna Vertikal Kiri */}
        <View style={[styles.colorStrip, { backgroundColor: courseColor }]} />

        {/* Konten Kartu */}
        <View style={styles.cardContent}>
          {/* Baris Atas: Kode MK, Kelas & SKS, Tugas Aktif Pill */}
          <View style={styles.cardTopRow}>
            <View style={styles.badgeGroup}>
              <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                <Text style={styles.codeBadgeText}>{item.code ?? 'MK'}</Text>
              </View>
              <Text style={styles.classSksText}>
                {item.className ? `${item.className} · ` : ''}{item.credits} SKS
              </Text>
            </View>

            {item.activeTaskCount > 0 && (
              <View style={styles.taskPill}>
                <View style={styles.taskDot} />
                <Text style={styles.taskPillText}>
                  {item.activeTaskCount} tugas aktif
                </Text>
              </View>
            )}
          </View>

          {/* Judul Mata Kuliah */}
          <Text style={styles.courseTitle}>{item.name}</Text>

          {/* Divider Line */}
          <View style={styles.dividerLine} />

          {/* Dosen & Jadwal Detail */}
          <View style={styles.detailsCol}>
            {item.lecturer && (
              <View style={styles.lecturerRow}>
                <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                <Text numberOfLines={1} style={styles.lecturerText}>
                  {item.lecturer}
                </Text>
              </View>
            )}

            <View style={styles.scheduleAndRoomRow}>
              <View style={styles.metaItem}>
                <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.metaText}>{item.scheduleSummary}</Text>
              </View>

              {item.room && (
                <View style={styles.metaItem}>
                  <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                  <Text style={styles.metaText}>{item.room}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Controls: Header, Semester Selector, Summary Bar */}
        <View style={styles.topSection}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Mata Kuliah</Text>
            <View style={styles.headerActions}>
              <Pressable
                style={styles.iconButton}
                accessibilityLabel="Cari Mata Kuliah"
              >
                <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                style={styles.iconButton}
                accessibilityLabel="Pengaturan Mata Kuliah"
              >
                <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          {/* Semester Selector */}
          <View style={styles.semesterButtonRow}>
            <Pressable
              style={styles.semesterButton}
              accessibilityLabel="Pilih Semester"
            >
              <Text style={styles.semesterButtonText}>
                {MOCK_SEMESTER.name} Ganjil 2026/2027
              </Text>
              <ChevronDown size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Summary Stat Bar */}
          <View style={styles.summaryBar}>
            <View style={styles.summaryLeft}>
              <Layers size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.summaryText}>
                Total {viewData.totalCourses} Mata Kuliah{' '}
                <Text style={styles.summaryDot}>·</Text> {viewData.totalCredits} SKS
              </Text>
            </View>
            <Pressable
              style={styles.addCourseButton}
              accessibilityLabel="Tambah Mata Kuliah Baru"
            >
              <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
              <Text style={styles.addCourseButtonText}>Tambah MK</Text>
            </Pressable>
          </View>
        </View>

        {/* Course Cards Vertical Feed */}
        <View style={styles.courseList}>
          {viewData.courses.map((c) => renderCourseCard(c))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
