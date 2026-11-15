import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  Trash2,
  User,
  MapPin,
  Clock,
  Plus,
  Calendar,
  CheckCircle2,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import {
  getCoursesFromDb,
  deleteCourseInDb,
} from '../../data/repositories/coursesRepo.ts';
import {
  getEventsFromDb,
  formatMinutesToTime,
} from '../../data/repositories/calendarRepo.ts';
import {
  getTasksFromDb,
  toggleTaskDoneInDb,
  formatTaskDueDate,
} from '../../data/repositories/tasksRepo.ts';
import type { Task } from '../../domain/types.ts';
import { styles } from './courseDetail.styles.ts';

const WEEKDAY_NAMES: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export default function CourseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [refreshKey, setRefreshKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  const course = useMemo(() => {
    const all = getCoursesFromDb();
    return all.find((c) => c.id === id);
  }, [id, refreshKey]);

  const courseEvents = useMemo(() => {
    if (!id) return [];
    return getEventsFromDb()
      .filter((e) => e.courseId === id && !e.deletedAt)
      .sort((a, b) => (a.weekday ?? 8) - (b.weekday ?? 8) || a.startMin - b.startMin);
  }, [id, refreshKey]);

  const [tasks, setTasks] = useState<Task[]>(() => {
    if (!id) return [];
    return getTasksFromDb().filter((t) => t.courseId === id && !t.deletedAt);
  });

  useFocusEffect(
    useCallback(() => {
      if (id) {
        setTasks(getTasksFromDb().filter((t) => t.courseId === id && !t.deletedAt));
      }
    }, [id])
  );

  const toggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const isNowDone = t.status !== 'DONE';
          toggleTaskDoneInDb(taskId, isNowDone);
          return {
            ...t,
            status: isNowDone ? 'DONE' : 'TODO',
            completedAt: isNowDone ? Date.now() : undefined,
          };
        }
        return t;
      })
    );
  };

  const handleDeleteCourse = () => {
    Alert.alert(
      'Hapus Mata Kuliah',
      `Yakin ingin menghapus "${course?.name}"? Jadwal dan tugas terkait tidak akan terhapus.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            if (id) {
              deleteCourseInDb(id);
              router.back();
            }
          },
        },
      ]
    );
  };

  if (!course) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={{ padding: 20 }}>
          <Text style={styles.headerTitle}>Mata kuliah tidak ditemukan</Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.addTaskButton, { marginTop: 16 }]}
          >
            <Text style={styles.addTaskButtonText}>Kembali</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const courseColor =
    THEME.colors.course[
      (course.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
    ] ?? THEME.colors.periwinkle;

  const activeTasks = tasks.filter((t) => t.status !== 'DONE');
  const doneTasks = tasks.filter((t) => t.status === 'DONE');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Row */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.backButtonContainer}>
              <View style={styles.backButtonShadow} />
              <Pressable
                onPress={() => router.back()}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                accessibilityLabel="Kembali"
              >
                <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
            <Text style={styles.headerTitle}>Detail Mata Kuliah</Text>
          </View>

          <Pressable
            onPress={handleDeleteCourse}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            accessibilityLabel="Hapus Mata Kuliah"
          >
            <Trash2 size={18} color={THEME.colors.coral} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* 2. Hero Card */}
        <View style={styles.heroCard}>
          <View style={[styles.heroColorStrip, { backgroundColor: courseColor }]} />

          <View style={styles.heroTopRow}>
            <View style={styles.badgeGroup}>
              {course.code && (
                <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                  <Text style={styles.codeBadgeText}>{course.code}</Text>
                </View>
              )}
              <Text style={styles.classSksText}>
                {course.className ? `${course.className} · ` : ''}{course.credits} SKS
              </Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>{course.name}</Text>

          <View style={styles.heroMetaCol}>
            {course.lecturer && (
              <View style={styles.metaRow}>
                <User size={15} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.metaText}>{course.lecturer}</Text>
              </View>
            )}
            {course.className && (
              <View style={styles.metaRow}>
                <MapPin size={15} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.metaText}>{course.className}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 3. Schedules Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Jadwal Perkuliahan</Text>
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>{courseEvents.length} Jadwal</Text>
          </View>
        </View>

        {courseEvents.length > 0 ? (
          <View style={styles.scheduleCardList}>
            {courseEvents.map((ev) => (
              <View key={ev.id} style={styles.scheduleCard}>
                <View style={styles.scheduleLeft}>
                  <View style={styles.dayBadge}>
                    <Text style={styles.dayBadgeText}>
                      {ev.weekday ? (WEEKDAY_NAMES[ev.weekday] ?? 'Hari') : 'Khusus'}
                    </Text>
                  </View>
                  <Text style={styles.scheduleTimeText}>
                    {formatMinutesToTime(ev.startMin)} - {formatMinutesToTime(ev.endMin)}
                  </Text>
                </View>

                {ev.room && (
                  <View style={styles.scheduleRoomRow}>
                    <MapPin size={13} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.scheduleRoomText}>{ev.room}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Belum ada jadwal untuk mata kuliah ini.</Text>
          </View>
        )}

        {/* 4. Tasks Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Tugas & Tenggat</Text>
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>{activeTasks.length} Aktif</Text>
          </View>
        </View>

        {tasks.length > 0 ? (
          <View style={styles.tasksCardList}>
            {tasks.map((t) => {
              const isDone = t.status === 'DONE';
              return (
                <View key={t.id} style={styles.taskItemCard}>
                  <Checkbox checked={isDone} onToggle={() => toggleTask(t.id)} />
                  <View style={styles.taskItemContent}>
                    <Text style={isDone ? styles.taskItemTitleDone : styles.taskItemTitle}>
                      {t.title}
                    </Text>
                    <View style={styles.taskDueRow}>
                      <Clock size={12} color="THEME.colors.muted" strokeWidth={2} />
                      <Text style={styles.taskDueText}>
                        {formatTaskDueDate(t.dueAt, t.dueHasTime)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Belum ada tugas untuk mata kuliah ini.</Text>
            <Pressable
              style={({ pressed }) => [
                styles.addTaskButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => router.push('/(tabs)/add')}
              accessibilityLabel="Tambah Tugas Baru"
            >
              <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
              <Text style={styles.addTaskButtonText}>Buat Tugas Baru</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
