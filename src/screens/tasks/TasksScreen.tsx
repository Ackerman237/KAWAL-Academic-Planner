import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Search,
  SlidersHorizontal,
  AlertTriangle,
  Clock,
  Calendar as CalendarIcon,
  CheckCircle,
  Bell,
  Settings,
  Plus,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import type { Task, TaskPriority } from '../../domain/types.ts';
import {
  buildTasksViewData,
  getTasksFromDb,
  toggleTaskDoneInDb,
  updateTaskDueAtInDb,
  type EnrichedTaskItem,
  type TasksTab,
} from '../../data/repositories/tasksRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { TaskDetailModal, type TaskDetailModalTask } from './TaskDetailModal.tsx';
import { TaskFilterModal, type TaskFilterOptions } from './components/TaskFilterModal.tsx';
import { styles } from './tasks.styles.ts';

function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  const label = priority === 2 ? 'Tinggi' : priority === 1 ? 'Sedang' : 'Rendah';
  return (
    <View style={styles.priorityBadge}>
      <Text style={styles.priorityText}>{label}</Text>
      <View style={styles.priorityBarsContainer}>
        <View style={[styles.bar, { height: 5 }, styles.barFilled]} />
        <View
          style={[
            styles.bar,
            { height: 8 },
            priority >= 1 ? styles.barFilled : styles.barEmpty,
          ]}
        />
        <View
          style={[
            styles.bar,
            { height: 11 },
            priority === 2 ? styles.barFilled : styles.barEmpty,
          ]}
        />
      </View>
    </View>
  );
}

export default function TasksScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TasksTab>('ALL');
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Ambil semester aktif dari database
  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, [refreshKey]);

  const allCourses = useMemo(() => {
    return getCoursesFromDb(activeSemester?.id);
  }, [activeSemester, refreshKey]);

  const [tasks, setTasks] = useState<Task[]>(() => getTasksFromDb(activeSemester?.id));
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isNoFilterModalOpen, setIsNoFilterModalOpen] = useState(false);
  const [isNoSearchModalOpen, setIsNoSearchModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions>({
    courseId: null,
    priority: null,
    sortBy: 'deadline',
  });

  // Reset filter mata kuliah jika courseId tidak ada di daftar mata kuliah semester ini
  useEffect(() => {
    if (filterOptions.courseId !== null && !allCourses.some((c) => c.id === filterOptions.courseId)) {
      setFilterOptions((prev) => ({ ...prev, courseId: null }));
    }
  }, [allCourses, filterOptions.courseId]);

  const isFilterActive =
    filterOptions.courseId !== null ||
    filterOptions.priority !== null ||
    filterOptions.sortBy !== 'deadline';

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_tasks', () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);
  // Undo hanya untuk aksi "tandai selesai"; status asli dipulihkan repo
  // lewat kolom prev_status, bukan dipaksa TODO.
  const [undoTask, setUndoTask] = useState<{ taskId: string; title: string } | null>(null);

  // Sinkronisasi data tugas dari SQLite saat layar difokuskan
  useFocusEffect(
    useCallback(() => {
      const activeSem = getSemestersFromDb().find((s) => s.isActive) ?? getSemestersFromDb()[0];
      setTasks(getTasksFromDb(activeSem?.id));
      setRefreshKey((k) => k + 1);
    }, [])
  );

  useEffect(() => {
    setTasks(getTasksFromDb(activeSemester?.id));
  }, [activeSemester?.id]);

  // Toggle status selesai tugas: commit ke DB dulu, lalu baca ulang dari DB
  // agar status asli (mis. DOING) ikut pulih saat dibuka kembali.
  const toggleTaskStatus = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const isNowDone = task.status !== 'DONE';
    try {
      toggleTaskDoneInDb(taskId, isNowDone);
    } catch (err: any) {
      Alert.alert('Gagal Memperbarui', err?.message || 'Tidak dapat mengubah status tugas.');
      return;
    }
    setTasks(getTasksFromDb(activeSemester?.id));

    if (isNowDone) {
      setUndoTask({ taskId, title: task.title });
    } else {
      setUndoTask(null);
    }
  };

  const handleUndoTaskDone = () => {
    if (!undoTask) return;
    try {
      toggleTaskDoneInDb(undoTask.taskId, false);
    } catch (err: any) {
      Alert.alert('Gagal Membatalkan', err?.message || 'Tidak dapat mengembalikan status tugas.');
      return;
    }
    setTasks(getTasksFromDb(activeSemester?.id));
    setUndoTask(null);
  };

  // Hitung view data secara reaktif
  const viewData = useMemo(() => {
    return buildTasksViewData({
      allTasks: tasks,
      allCourses: allCourses,
      semesterId: activeSemester?.id ?? '',
      nowTime: Date.now(),
    });
  }, [tasks, allCourses, activeSemester]);

  const applyFilterAndSort = useCallback(
    (items: EnrichedTaskItem[]) => {
      let result = items;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        result = result.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.courseName && t.courseName.toLowerCase().includes(q))
        );
      }
      if (filterOptions.courseId !== null) {
        result = result.filter((t) => t.courseId === filterOptions.courseId);
      }
      if (filterOptions.priority !== null) {
        result = result.filter((t) => t.priority === filterOptions.priority);
      }
      if (filterOptions.sortBy === 'priority') {
        result = [...result].sort((a, b) => b.priority - a.priority);
      } else if (filterOptions.sortBy === 'course') {
        result = [...result].sort((a, b) => (a.courseName || '').localeCompare(b.courseName || ''));
      }
      return result;
    },
    [filterOptions, searchQuery]
  );

  const displayedOverdueTasks = useMemo(
    () => applyFilterAndSort(viewData.overdueTasks),
    [applyFilterAndSort, viewData.overdueTasks]
  );
  const displayedThisWeekTasks = useMemo(
    () => applyFilterAndSort(viewData.thisWeekTasks),
    [applyFilterAndSort, viewData.thisWeekTasks]
  );
  const displayedLaterTasks = useMemo(
    () => applyFilterAndSort(viewData.laterTasks),
    [applyFilterAndSort, viewData.laterTasks]
  );
  const displayedDoneTasks = useMemo(
    () => applyFilterAndSort(viewData.doneTasks),
    [applyFilterAndSort, viewData.doneTasks]
  );
  const displayedUrgentTasks = useMemo(
    () => applyFilterAndSort(viewData.urgentTasks),
    [applyFilterAndSort, viewData.urgentTasks]
  );

  // Render kartu tugas aktif
  const renderTaskCard = (task: EnrichedTaskItem, isOverdue: boolean = false) => {
    const courseColor =
      THEME.colors.course[
        (task.courseColorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;

    return (
      <View key={task.id} style={styles.taskCard}>
        <View style={styles.taskCardTopRow}>
          <Checkbox
            checked={false}
            onToggle={() => toggleTaskStatus(task.id)}
          />
          <Pressable
            style={styles.taskMainCol}
            onPress={() => setSelectedTask(task)}
            accessibilityRole="button"
            accessibilityLabel={`Buka detail tugas ${task.title}`}
          >
            {/* Meta row: Course & Priority */}
            <View style={styles.taskMetaRow}>
              <View
                style={[
                  styles.courseBadge,
                  { backgroundColor: courseColor },
                ]}
              >
                <Text numberOfLines={1} style={styles.courseBadgeText}>
                  {task.courseName ?? 'Umum'}
                </Text>
              </View>
              <PriorityIndicator priority={task.priority} />
            </View>

            {/* Title */}
            <Text style={styles.taskTitle}>{task.title}</Text>

            {/* Due date row */}
            <View style={styles.dueRow}>
              {isOverdue ? (
                <>
                  <Clock size={14} color={THEME.colors.coral} strokeWidth={2.5} />
                  <Text style={styles.dueTextOverdue}>
                    {task.formattedDue} ({task.overdueText})
                  </Text>
                </>
              ) : (
                <>
                  <Clock size={14} color={THEME.colors.muted} strokeWidth={2} />
                  <Text style={styles.dueTextNormal}>{task.formattedDue}</Text>
                </>
              )}
            </View>
          </Pressable>
        </View>

        {/* Quick action buttons untuk kartu Overdue */}
        {isOverdue && (
          <View style={styles.quickActionsRow}>
            <Pressable
              style={({ pressed }) => [
                styles.rescheduleButton,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => {
                const found = tasks.find((t) => t.id === task.id);
                if (found) {
                  setSelectedTask({
                    ...found,
                    courseName: task.courseName,
                    courseColorKey: task.courseColorKey,
                  });
                }
              }}
              accessibilityLabel="Jadwal ulang tugas"
            >
              <Text style={styles.rescheduleButtonText}>Jadwal ulang</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.completeQuickButton,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => toggleTaskStatus(task.id)}
              accessibilityLabel="Tandai tugas selesai"
            >
              <Text style={styles.completeQuickButtonText}>Selesai</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  // Render kartu tugas yang sudah selesai
  const renderCompletedCard = (task: EnrichedTaskItem) => {
    const courseColor =
      THEME.colors.course[
        (task.courseColorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;

    return (
      <View key={task.id} style={styles.taskCardCompleted}>
        <View style={styles.taskCardTopRow}>
          <Checkbox
            checked={true}
            onToggle={() => toggleTaskStatus(task.id)}
          />
          <Pressable
            style={styles.taskMainCol}
            onPress={() => setSelectedTask(task)}
            accessibilityRole="button"
            accessibilityLabel={`Buka detail tugas ${task.title}`}
          >
            <View style={styles.taskMetaRow}>
              <View
                style={[
                  styles.courseBadge,
                  { backgroundColor: courseColor, opacity: 0.75 },
                ]}
              >
                <Text numberOfLines={1} style={styles.courseBadgeText}>
                  {task.courseName ?? 'Umum'}
                </Text>
              </View>
              <View style={styles.donePill}>
                <Text style={styles.donePillText}>SELESAI</Text>
              </View>
            </View>

            <Text style={styles.taskTitleDone}>{task.title}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Header (Fixed Height 64px, Posisi Terkunci) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Daftar Tugas</Text>
          <View style={styles.activeCountBadge}>
            <Text style={styles.activeCountText}>
              {viewData.totalActiveCount} Aktif
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              isFilterActive && { backgroundColor: THEME.colors.primary },
              (viewData.totalActiveCount + viewData.doneTasks.length === 0) && styles.iconButtonDisabled,
              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Filter tugas"
            onPress={() => {
              if (viewData.totalActiveCount + viewData.doneTasks.length === 0) {
                setIsNoFilterModalOpen(true);
                return;
              }
              setIsFilterModalOpen(true);
            }}
          >
            <SlidersHorizontal
              size={18}
              color={
                viewData.totalActiveCount + viewData.doneTasks.length === 0
                  ? THEME.colors.muted
                  : THEME.colors.ink
              }
              strokeWidth={2.5}
            />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
              (viewData.totalActiveCount + viewData.doneTasks.length === 0) && styles.iconButtonDisabled,
              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cari tugas"
            onPress={() => {
              if (viewData.totalActiveCount + viewData.doneTasks.length === 0) {
                setIsNoSearchModalOpen(true);
                return;
              }
              setIsSearchOpen((prev) => !prev);
              if (isSearchOpen) setSearchQuery('');
            }}
          >
            <Search
              size={18}
              color={
                viewData.totalActiveCount + viewData.doneTasks.length === 0
                  ? THEME.colors.muted
                  : THEME.colors.ink
              }
              strokeWidth={2.5}
            />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Pengaturan Notifikasi & Alarm"
            onPress={() => setIsNotifModalOpen(true)}
          >
            <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Buka Pengaturan"
            onPress={() => router.push('/settings')}
          >
            <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </View>

      {isSearchOpen && (
        <View style={styles.searchBarContainer}>
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari tugas atau mata kuliah..."
            leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
            onClear={() => setSearchQuery('')}
            autoFocus
            accessibilityLabel="Kotak pencarian tugas"
          />
        </View>
      )}

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* 2. Segmented Control Tabs */}
        <View style={styles.tabsContainer} accessibilityRole="tablist">
          <Pressable
            onPress={() => setActiveTab('ALL')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'ALL' }}
            accessibilityLabel={`Semua tugas, ${viewData.totalActiveCount} aktif`}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'ALL' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'ALL' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'ALL' && styles.tabTextActive,
              ]}
            >
              Semua ({viewData.totalActiveCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('URGENT')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'URGENT' }}
            accessibilityLabel={`Tugas mendesak, ${viewData.urgentCount} tugas`}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'URGENT' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'URGENT' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'URGENT' && styles.tabTextActive,
              ]}
            >
              Mendesak ({viewData.urgentCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('DONE')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'DONE' }}
            accessibilityLabel={`Tugas selesai, ${viewData.doneCount} tugas`}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'DONE' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'DONE' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'DONE' && styles.tabTextActive,
              ]}
            >
              Selesai ({viewData.doneCount})
            </Text>
          </Pressable>
        </View>

        {/* 3. Tab: SEMUA */}
        {activeTab === 'ALL' && (
          <>
            {/* Section A: Terlambat */}
            {displayedOverdueTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.overdueHeaderBadge}>
                    <AlertTriangle size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.overdueHeaderText}>
                      Terlambat ({displayedOverdueTasks.length})
                    </Text>
                  </View>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedOverdueTasks.map((t) => renderTaskCard(t, true))}
                </View>
              </View>
            )}

            {/* Section B: Minggu Ini */}
            {displayedThisWeekTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeaderTitle}>
                    Minggu ini ({displayedThisWeekTasks.length})
                  </Text>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedThisWeekTasks.map((t) => renderTaskCard(t, false))}
                </View>
              </View>
            )}

            {/* Section C: Nanti */}
            {displayedLaterTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeaderTitle}>
                    Nanti ({displayedLaterTasks.length})
                  </Text>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedLaterTasks.map((t) => renderTaskCard(t, false))}
                </View>
              </View>
            )}

            {/* Section D: Telah Selesai */}
            {displayedDoneTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.completedHeaderRow}>
                  <View style={styles.completedTitleGroup}>
                    <Text style={styles.completedHeaderText}>
                      Telah Selesai ({displayedDoneTasks.length})
                    </Text>
                    <CheckCircle size={16} color={THEME.colors.muted} strokeWidth={2.5} />
                  </View>
                  <Pressable onPress={() => setHideCompleted((prev) => !prev)}>
                    <Text style={styles.toggleHideText}>
                      {hideCompleted ? 'Tampilkan' : 'Sembunyikan'}
                    </Text>
                  </Pressable>
                </View>

                {!hideCompleted && (
                  <View style={styles.taskCardList}>
                    {displayedDoneTasks.map((t) => renderCompletedCard(t))}
                  </View>
                )}
              </View>
            )}

            {/* Empty state jika semua kosong */}
            {displayedOverdueTasks.length === 0 &&
              displayedThisWeekTasks.length === 0 &&
              displayedLaterTasks.length === 0 &&
              displayedDoneTasks.length === 0 && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {isFilterActive
                    ? 'Tidak ada tugas sesuai filter'
                    : tasks.length === 0
                    ? 'Belum Ada Tugas'
                    : 'Semua tugas tuntas!'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {isFilterActive
                    ? 'Coba ubah kriteria filter untuk melihat tugas lainnya.'
                    : tasks.length === 0
                    ? 'Semester ini belum memiliki tugas. Ketuk tombol di bawah untuk menambah tugas baru.'
                    : 'Tidak ada tugas yang tertunda saat ini. Santai sejenak!'}
                </Text>
                {tasks.length === 0 && !isFilterActive && (
                  <Pressable
                    onPress={() => router.push('/(tabs)/add')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: THEME.colors.primary,
                      borderWidth: THEME.shapes.border.width,
                      borderColor: THEME.colors.ink,
                      borderRadius: THEME.shapes.radius.input,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      marginTop: 12,
                      alignSelf: 'center',
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah Tugas Baru"
                  >
                    <Plus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text
                      style={{
                        fontFamily: THEME.typography.fonts.headline,
                        fontSize: 12,
                        fontWeight: '700',
                        color: THEME.colors.ink,
                      }}
                    >
                      Tambah Tugas
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}

        {/* 4. Tab: MENDESAK */}
        {activeTab === 'URGENT' && (
          <View style={styles.section}>
            {displayedUrgentTasks.length > 0 ? (
              <View style={styles.taskCardList}>
                {displayedUrgentTasks.map((t) =>
                  renderTaskCard(t, Boolean(t.overdueText))
                )}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Tidak ada tugas mendesak</Text>
                <Text style={styles.emptySubtitle}>
                  Semua tugas berada dalam jadwal aman dan terkendali.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 5. Tab: SELESAI */}
        {activeTab === 'DONE' && (
          <View style={styles.section}>
            {displayedDoneTasks.length > 0 ? (
              <View style={styles.taskCardList}>
                {displayedDoneTasks.map((t) => renderCompletedCard(t))}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Belum ada tugas selesai</Text>
                <Text style={styles.emptySubtitle}>
                  Tugas yang Anda tandai selesai akan tercatat di sini.
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Detail tugas: tenggat, catatan, tandai selesai */}
      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(t) => toggleTaskStatus(t.id)}
        onTaskUpdated={(updated) =>
          setTasks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)))
        }
      />

      {/* Modal Filter Tugas */}
      <TaskFilterModal
        visible={isFilterModalOpen}
        courses={allCourses}
        filters={filterOptions}
        onApply={setFilterOptions}
        onClose={() => setIsFilterModalOpen(false)}
      />

      <UndoSnackbar
        visible={undoTask !== null}
        message={undoTask ? `Tugas "${undoTask.title}" selesai` : ''}
        onUndo={handleUndoTaskDone}
        onDismiss={() => setUndoTask(null)}
      />

      {/* Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />

      {/* Modal Peringatan: Tidak Ada Tugas untuk Difilter */}
      <KawalConfirmModal
        visible={isNoFilterModalOpen}
        title="Tidak Ada Tugas"
        message="Belum ada tugas di semester ini untuk difilter atau diurutkan. Silakan tambahkan tugas terlebih dahulu."
        variant="info"
        confirmLabel="+ Tambah Tugas"
        cancelLabel="Tutup"
        onConfirm={() => {
          setIsNoFilterModalOpen(false);
          router.push('/(tabs)/add?type=task');
        }}
        onCancel={() => setIsNoFilterModalOpen(false)}
      />

      {/* Modal Peringatan: Pencarian Tidak Tersedia */}
      <KawalConfirmModal
        visible={isNoSearchModalOpen}
        title="Pencarian Tidak Tersedia"
        message="Belum ada tugas yang terdaftar di semester ini untuk dicari."
        variant="info"
        confirmLabel="Mengerti"
        onCancel={() => setIsNoSearchModalOpen(false)}
      />
    </SafeAreaView>
  );
}
